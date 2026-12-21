"""Minimal real task dispatcher; never fabricates model output."""
from uuid import uuid4

from .agents import AGENTS
from .providers.base import ProviderAdapter, ProviderNotConfigured
from .schemas import AgentEvent, AgentId, AgentResult, AgentStatus, AgentTask, RunRequest, RunResponse


class AgentOrchestrator:
    def __init__(self, providers: dict[AgentId, ProviderAdapter] | None = None):
        self.providers = providers or {}
        self.agent_index = {agent.id: agent for agent in AGENTS}

    async def run(self, request: RunRequest) -> RunResponse:
        run_id = str(uuid4())
        selected = request.agents or [AgentId.STRATEGOS, AgentId.DEVILS_ADVOCATE, AgentId.SECURITY]
        selected = list(dict.fromkeys(selected))
        missing = [agent_id.value for agent_id in selected if agent_id not in self.providers]
        if missing:
            raise ProviderNotConfigured(
                "No approved provider adapter is configured for: " + ", ".join(missing)
            )

        events: list[AgentEvent] = []
        results: list[AgentResult] = []
        for agent_id in selected:
            definition = self.agent_index[agent_id]
            task = AgentTask(run_id=run_id, agent_id=agent_id, objective=request.objective, context=request.context)
            events.append(AgentEvent(run_id=run_id, agent_id=agent_id, status=AgentStatus.QUEUED))
            events.append(AgentEvent(run_id=run_id, agent_id=agent_id, status=AgentStatus.RUNNING))
            result = await self.providers[agent_id].execute(task, definition.role)
            if result.run_id != run_id or result.task_id != task.task_id or result.agent_id != agent_id:
                raise ValueError("Provider returned a result that does not match its assigned task.")
            results.append(result)
            events.append(AgentEvent(run_id=run_id, agent_id=agent_id, status=AgentStatus.COMPLETED))
        return RunResponse(run_id=run_id, status="completed", assigned_agents=selected, events=events, results=results)
