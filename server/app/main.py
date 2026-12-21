"""FastAPI entry point for the RAO JARVIS runtime foundation."""
from fastapi import FastAPI, HTTPException

from .agents import AGENTS
from .orchestrator import AgentOrchestrator
from .providers.base import ProviderNotConfigured
from .schemas import RunRequest, RunResponse

app = FastAPI(title="RAO JARVIS Agent Runtime", version="0.1.0",
              description="Provider-neutral agent orchestration foundation. No provider is enabled by default.")
orchestrator = AgentOrchestrator()


@app.get("/health")
async def health():
    return {"status": "ok", "runtime": "foundation", "provider_count": len(orchestrator.providers)}


@app.get("/v1/agents")
async def list_agents():
    return {"agents": [agent.model_dump(mode="json") for agent in AGENTS]}


@app.post("/v1/runs", response_model=RunResponse)
async def create_run(request: RunRequest):
    try:
        return await orchestrator.run(request)
    except ProviderNotConfigured as exc:
        raise HTTPException(status_code=503, detail={
            "code": "provider_not_configured",
            "message": str(exc),
            "next_step": "Configure an approved server-side provider adapter; no fake response was generated.",
        }) from exc
    except ValueError as exc:
        raise HTTPException(status_code=502, detail={"code": "provider_contract_error", "message": str(exc)}) from exc
