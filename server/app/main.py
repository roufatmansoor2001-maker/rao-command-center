"""FastAPI entry point for the RAO JARVIS runtime."""
import hashlib
import hmac
import os
import secrets

import httpx
import time
from uuid import uuid4

from fastapi import BackgroundTasks, Depends, FastAPI, Header, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware

from .agents import AGENTS
from .orchestrator import AgentOrchestrator
from .persistence import EventStore
from .providers.base import ProviderNotConfigured
from .providers.http_models import COMPATIBLE_PROVIDERS, HttpModelProvider
from .schemas import AgentEvent, AgentId, AgentStatus, AgentTask, ChatRequest, DashboardLogin, RunRequest, RunResponse, SpeechRequest

store = EventStore()
providers = {}
SUPPORTED_PROVIDERS = COMPATIBLE_PROVIDERS | {"openai", "anthropic", "gemini"}
for agent in AgentId:
    provider_name = os.getenv(f"RAO_AGENT_PROVIDER_{agent.value}", "").strip().lower()
    if provider_name in SUPPORTED_PROVIDERS:
        adapter = HttpModelProvider.from_env(provider_name)
        if adapter:
            providers[agent] = adapter

orchestrator = AgentOrchestrator(providers=providers, store=store, max_agents_per_run=6)
app = FastAPI(
    title="RAO JARVIS Agent Runtime",
    version="0.4.0",
    description="Private multi-agent runtime with independent provider routing per agent.",
)

_allowed_origins = [x.strip() for x in os.getenv("RAO_ALLOWED_ORIGINS", "https://roufatmansoor2001-maker.github.io,http://localhost:8000,http://127.0.0.1:8000").split(",") if x.strip()]
app.add_middleware(CORSMiddleware, allow_origins=_allowed_origins, allow_credentials=True, allow_methods=["GET", "POST", "OPTIONS"], allow_headers=["Authorization", "Content-Type"])


def _allowed_origin(origin: str | None) -> bool:
    return bool(origin and origin in _allowed_origins)


def _session_signature(expiry: str) -> str:
    secret = os.getenv("RAO_API_TOKEN", "")
    return hmac.new(secret.encode(), expiry.encode(), hashlib.sha256).hexdigest()


def _valid_session(value: str | None) -> bool:
    if not value or "." not in value or not os.getenv("RAO_API_TOKEN"):
        return False
    expiry, signature = value.split(".", 1)
    if not expiry.isdigit() or int(expiry) < int(time.time()):
        return False
    return secrets.compare_digest(signature, _session_signature(expiry))


@app.post("/auth/login")
async def dashboard_login(payload: DashboardLogin, request: Request, response: Response):
    expected_password = os.getenv("RAO_DASHBOARD_PASSWORD", "")
    api_secret = os.getenv("RAO_API_TOKEN", "")
    if not expected_password or not api_secret:
        raise HTTPException(status_code=503, detail="Dashboard login is not configured. Set RAO_DASHBOARD_PASSWORD and RAO_API_TOKEN on the server.")
    if not _allowed_origin(request.headers.get("origin")):
        raise HTTPException(status_code=403, detail="Untrusted browser origin.")
    supplied = payload.password
    if not isinstance(supplied, str) or not secrets.compare_digest(supplied, expected_password):
        raise HTTPException(status_code=401, detail="Incorrect dashboard password.")
    expiry = str(int(time.time()) + 8 * 60 * 60)
    response.set_cookie(
        "rao_session", expiry + "." + _session_signature(expiry),
        max_age=8 * 60 * 60, httponly=True, secure=True,
        samesite="none", path="/",
    )
    return {"authenticated": True, "expires_in": 28800, "session_token": expiry + "." + _session_signature(expiry)}


@app.post("/auth/logout")
async def dashboard_logout(response: Response):
    response.delete_cookie("rao_session", path="/", secure=True, httponly=True, samesite="none")
    return {"authenticated": False}


async def require_api_key(
    request: Request,
    authorization: str | None = Header(default=None),
):
    expected = os.getenv("RAO_API_TOKEN")
    if not expected:
        if os.getenv("RAO_ENV", "production").lower() != "development":
            raise HTTPException(status_code=503, detail="RAO_API_TOKEN is required in production.")
        return
    supplied = authorization.removeprefix("Bearer ").strip() if authorization else ""
    bearer_ok = bool(supplied and secrets.compare_digest(supplied, expected))
    session_bearer_ok = _valid_session(supplied)
    cookie_ok = _valid_session(request.cookies.get("rao_session"))
    if (cookie_ok or session_bearer_ok) and request.method not in {"GET", "HEAD", "OPTIONS"}:
        if not _allowed_origin(request.headers.get("origin")):
            raise HTTPException(status_code=403, detail="Untrusted browser origin.")
    if not (bearer_ok or session_bearer_ok or cookie_ok):
        raise HTTPException(status_code=401, detail="Authentication required. Sign in to the RAO dashboard.")


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "runtime": "multi-agent-provider-router",
        "configured_agent_providers": len(providers),
        "agent_provider_status": {
            agent.value: providers[agent].provider_name if agent in providers else "not_configured"
            for agent in AgentId
        },
        "authentication": (
            "enabled" if os.getenv("RAO_API_TOKEN") else
            "disabled_development" if os.getenv("RAO_ENV", "production").lower() == "development" else
            "misconfigured"
        ),
    }


@app.get("/v1/agents", dependencies=[Depends(require_api_key)])
async def list_agents():
    return {"agents": [agent.model_dump(mode="json") for agent in AGENTS]}


async def _execute_background_run(request: RunRequest, run_id: str):
    try:
        await orchestrator.run(request, run_id=run_id, create_run=False)
    except Exception as exc:
        # Preserve a specific failing-agent event when the orchestrator already recorded one.
        history = store.get_run(run_id) or {}
        has_error = any(
            row.get("payload", {}).get("status") == AgentStatus.ERROR.value
            for row in history.get("events", [])
        )
        if not has_error:
            event = AgentEvent(
                run_id=run_id,
                agent_id=AgentId.JARVIS,
                status=AgentStatus.ERROR,
                detail=f"Run failed ({type(exc).__name__}). Check server logs for the private diagnostic.",
            )
            store.add_event(event)
        store.finish_run(run_id, "error")


@app.post("/v1/runs/start", dependencies=[Depends(require_api_key)])
async def start_run(request: RunRequest, background_tasks: BackgroundTasks):
    # Validate provider readiness before acknowledging a background job.
    try:
        orchestrator.validate_request(request)
    except ProviderNotConfigured as exc:
        raise HTTPException(status_code=503, detail={
            "code": "provider_not_configured",
            "message": str(exc),
            "next_step": "Configure approved provider credentials as server-side environment secrets.",
        }) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail={"code": "invalid_run", "message": str(exc)}) from exc
    run_id = str(uuid4())
    store.start_run(run_id, request.objective)
    background_tasks.add_task(_execute_background_run, request, run_id)
    return {"run_id": run_id, "status": "queued"}


@app.post("/v1/runs", response_model=RunResponse, dependencies=[Depends(require_api_key)])
async def create_run(request: RunRequest):
    try:
        return await orchestrator.run(request)
    except ProviderNotConfigured as exc:
        raise HTTPException(status_code=503, detail={
            "code": "provider_not_configured",
            "message": str(exc),
            "next_step": "Configure approved provider credentials as server-side environment secrets.",
        }) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail={"code": "invalid_run", "message": str(exc)}) from exc


@app.get("/v1/runs/{run_id}", dependencies=[Depends(require_api_key)])
async def get_run(run_id: str):
    data = store.get_run(run_id)
    if not data:
        raise HTTPException(status_code=404, detail="Run not found.")
    return data




@app.post("/v1/chat", dependencies=[Depends(require_api_key)])
async def chat(request: ChatRequest):
    provider = providers.get(AgentId.JARVIS)
    if not provider:
        raise HTTPException(status_code=503, detail={
            "code": "jarvis_provider_not_configured",
            "message": "JARVIS has no active model provider.",
            "next_step": "Configure RAO_AGENT_PROVIDER_JARVIS and its provider credentials as server-side environment secrets.",
        })
    history = [{"role": item.role, "content": item.content} for item in request.messages]
    task = AgentTask(
        run_id=str(uuid4()),
        agent_id=AgentId.JARVIS,
        objective=request.message,
        context={"conversation": history, "language": "Greek unless the user writes in another language."},
    )
    try:
        result = await provider.execute(task, "Personal executive assistant for RAO Logistics. Answer naturally, accurately, and in the user's language. Distinguish facts from assumptions. Never claim an external action was completed unless verified. Require explicit user approval before payments, transfers, messages, or binding actions.")
    except Exception as exc:
        raise HTTPException(status_code=502, detail={
            "code": "provider_request_failed",
            "message": "The configured AI provider did not return a valid response.",
            "diagnostic": type(exc).__name__,
        }) from exc
    return {"answer": result.summary, "agent": "JARVIS", "provider": provider.provider_name}


@app.post("/v1/speech", dependencies=[Depends(require_api_key)])
async def fish_audio_speech(request: SpeechRequest):
    api_key = os.getenv("FISH_API_KEY", "").strip()
    if not api_key:
        raise HTTPException(status_code=503, detail={
            "code": "fish_audio_not_configured",
            "message": "Fish Audio is not configured. Add FISH_API_KEY as a private server environment variable.",
        })
    model = os.getenv("FISH_AUDIO_MODEL", "s3-pro-free").strip() or "s3-pro-free"
    reference_id = request.reference_id or os.getenv("FISH_AUDIO_REFERENCE_ID", "").strip()
    payload = {"text": request.text, "format": "mp3", "latency": "balanced"}
    if reference_id:
        payload["reference_id"] = reference_id
    try:
        async with httpx.AsyncClient(timeout=60) as client:
            upstream = await client.post(
                "https://api.fish.audio/v1/tts",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                    "model": model,
                },
                json=payload,
            )
        if upstream.status_code >= 400:
            raise HTTPException(status_code=502, detail={
                "code": "fish_audio_upstream_error",
                "message": "Fish Audio rejected speech generation.",
                "upstream_status": upstream.status_code,
            })
        if not upstream.content:
            raise HTTPException(status_code=502, detail="Fish Audio returned an empty audio response.")
        return Response(content=upstream.content, media_type="audio/mpeg", headers={"Cache-Control": "no-store"})
    except httpx.TimeoutException as exc:
        raise HTTPException(status_code=504, detail="Fish Audio speech generation timed out.") from exc
    except httpx.RequestError as exc:
        raise HTTPException(status_code=502, detail="Could not reach Fish Audio.") from exc
