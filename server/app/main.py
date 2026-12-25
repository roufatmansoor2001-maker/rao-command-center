"""FastAPI entry point for the RAO JARVIS runtime."""
import os
import secrets
from uuid import uuid4

from fastapi import BackgroundTasks, Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .agents import AGENTS
from .orchestrator import AgentOrchestrator
from .persistence import EventStore
from .providers.base import ProviderNotConfigured
from .providers.http_models import COMPATIBLE_PROVIDERS, HttpModelProvider
from .schemas import AgentEvent, AgentId, AgentStatus, RunRequest, RunResponse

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
app.add_middleware(CORSMiddleware, allow_origins=_allowed_origins, allow_credentials=False, allow_methods=["GET", "POST", "OPTIONS"], allow_headers=["Authorization", "Content-Type"])


async def require_api_key(authorization: str | None = Header(default=None)):
    expected = os.getenv("RAO_API_TOKEN")
    if not expected:
        # Development mode only. Production deployment must set RAO_API_TOKEN.
        if os.getenv("RAO_ENV", "production").lower() != "development":
            raise HTTPException(status_code=503, detail="RAO_API_TOKEN is required in production.")
        return
    supplied = authorization.removeprefix("Bearer ").strip() if authorization else ""
    if not secrets.compare_digest(supplied, expected):
        raise HTTPException(status_code=401, detail="Invalid or missing bearer token.")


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
