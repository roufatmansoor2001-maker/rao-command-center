"""Provider-neutral, auditable multi-agent orchestration."""
from uuid import uuid4

from .agents import AGENTS
from .persistence import EventStore
from .providers.base import ProviderAdapter, ProviderNotConfigured
from .schemas import (
    AgentEvent, AgentId, AgentMessage, AgentResult, AgentStatus, AgentTask,
    RunRequest, RunResponse,
)


class AgentOrchestrator:
    def __init__(
        self,
        providers: dict[AgentId, ProviderAdapter] | None = None,
        store: EventStore | None = None,
        max_agents_per_run: int = 6,
    ):
        self.providers = providers or {}
        self.store = store or EventStore()
        self.max_agents_per_run = max_agents_per_run
        self.agent_index = {agent.id: agent for agent in AGENTS}

    def validate_request(self, request: RunRequest) -> list[AgentId]:
        """Resolve specialists and fail before creating a run if any provider is unavailable."""
        selected = request.agents or [
            AgentId.STRATEGOS, AgentId.PROFIT_HUNTER,
            AgentId.DEVILS_ADVOCATE, AgentId.SECURITY,
        ]
        selected = list(dict.fromkeys(selected))
        if AgentId.JARVIS in selected:
            selected.remove(AgentId.JARVIS)
        if len(selected) > self.max_agents_per_run:
            raise ValueError(f"Run limit is {self.max_agents_per_run} specialist agents.")
        if not selected:
            raise ValueError("Select at least one specialist agent.")
        missing = [agent.value for agent in selected if agent not in self.providers]
        if missing:
            raise ProviderNotConfigured("No approved provider configured for: " + ", ".join(missing))
        return selected

    async def run(self, request: RunRequest, run_id: str | None = None, create_run: bool = True) -> RunResponse:
        run_id = run_id or str(uuid4())
        selected = self.validate_request(request)

        events: list[AgentEvent] = []
        results: list[AgentResult] = []
        previous_messages: list[AgentMessage] = []
        if create_run:
            self.store.start_run(run_id, request.objective)

        for agent_id in selected:
            definition = self.agent_index[agent_id]
            task = AgentTask(
                run_id=run_id,
                agent_id=agent_id,
                objective=request.objective,
                context={
                    **request.context,
                    "prior_agent_results": [
                        {
                            "agent_id": result.agent_id.value,
                            "summary": result.summary,
                            "findings": result.findings,
                            "risks": result.risks,
                        }
                        for result in results
                    ],
                    "prior_agent_messages": [m.model_dump(mode="json") for m in previous_messages],
                },
            )
            for status in (AgentStatus.QUEUED, AgentStatus.RUNNING):
                event = AgentEvent(run_id=run_id, agent_id=agent_id, status=status)
                events.append(event)
                self.store.add_event(event)
            try:
                result = await self.providers[agent_id].execute(task, definition.role)
                if result.run_id != run_id or result.task_id != task.task_id or result.agent_id != agent_id:
                    raise ValueError("Provider returned a result that does not match its assigned task.")
            except Exception as exc:
                failure = AgentEvent(
                    run_id=run_id,
                    agent_id=agent_id,
                    status=AgentStatus.ERROR,
                    detail=f"Agent failed ({type(exc).__name__}). Check server logs for the private diagnostic.",
                )
                events.append(failure)
                self.store.add_event(failure)
                self.store.finish_run(run_id, "error")
                raise
            results.append(result)
            self.store.add_result(result)

            # Explicit, persisted handoff: the next specialist receives the preceding result.
            if len(selected) > 1 and agent_id != selected[-1]:
                next_agent = selected[selected.index(agent_id) + 1]
                message = AgentMessage(
                    run_id=run_id,
                    from_agent=agent_id,
                    to_agent=next_agent,
                    message_type="finding_handoff",
                    content=(
                        f"{definition.name} findings for the shared task: {result.summary}\n"
                        f"Findings: {'; '.join(result.findings)}\n"
                        f"Risks: {'; '.join(result.risks)}"
                    ),
                )
                previous_messages.append(message)
                self.store.add_message(message)

            event = AgentEvent(run_id=run_id, agent_id=agent_id, status=AgentStatus.COMPLETED)
            events.append(event)
            self.store.add_event(event)

        # JARVIS synthesis is a real provider call when configured; otherwise results remain
        # explicitly unsynthesized rather than inventing a master response.
        synthesis = None
        jarvis_provider = self.providers.get(AgentId.JARVIS)
        if jarvis_provider:
            synthesis_task = AgentTask(
                run_id=run_id,
                agent_id=AgentId.JARVIS,
                objective="Synthesize specialist findings. Resolve conflicts, state uncertainty, cite evidence IDs, and list open questions.",
                context={
                    "user_objective": request.objective,
                    "specialist_results": [r.model_dump(mode="json") for r in results],
                    "inter_agent_messages": [m.model_dump(mode="json") for m in previous_messages],
                },
            )
            event = AgentEvent(run_id=run_id, agent_id=AgentId.JARVIS, status=AgentStatus.RUNNING)
            events.append(event)
            self.store.add_event(event)
            try:
                master = await jarvis_provider.execute(synthesis_task, self.agent_index[AgentId.JARVIS].role)
                if master.run_id != run_id or master.task_id != synthesis_task.task_id or master.agent_id != AgentId.JARVIS:
                    raise ValueError("JARVIS provider returned a result for a different task.")
            except Exception as exc:
                failure = AgentEvent(
                    run_id=run_id,
                    agent_id=AgentId.JARVIS,
                    status=AgentStatus.ERROR,
                    detail=f"JARVIS synthesis failed ({type(exc).__name__}). Check server logs for the private diagnostic.",
                )
                events.append(failure)
                self.store.add_event(failure)
                self.store.finish_run(run_id, "error")
                raise
            synthesis = master.summary
            self.store.add_result(master)
            event = AgentEvent(run_id=run_id, agent_id=AgentId.JARVIS, status=AgentStatus.COMPLETED)
            events.append(event)
            self.store.add_event(event)

        self.store.finish_run(run_id, "completed" if synthesis else "awaiting_jarvis_synthesis")
        return RunResponse(
            run_id=run_id,
            status="completed" if synthesis else "awaiting_jarvis_synthesis",
            assigned_agents=selected,
            events=events,
            results=results,
            synthesis=synthesis,
            messages=previous_messages,
        )
