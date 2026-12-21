import pytest
from app.agents import AGENTS
from app.orchestrator import AgentOrchestrator
from app.persistence import EventStore
from app.providers.base import ProviderNotConfigured
from app.schemas import AgentId, AgentResult, AgentStatus, RunRequest

class FakeProvider:
    provider_name = "test-only"
    def __init__(self):
        self.system_prompts = []
    async def execute(self, task, system_role):
        self.system_prompts.append((task.agent_id, system_role))
        return AgentResult(run_id=task.run_id, task_id=task.task_id, agent_id=task.agent_id,
                           summary=f"Test result for {system_role.splitlines()[0]}", confidence=0.5)

@pytest.mark.asyncio
async def test_dispatches_real_tasks_to_selected_adapters():
    provider = FakeProvider()
    orchestrator = AgentOrchestrator({AgentId.STRATEGOS: provider, AgentId.SECURITY: provider})
    response = await orchestrator.run(RunRequest(objective="Review the rollout", agents=[AgentId.STRATEGOS, AgentId.SECURITY]))
    assert response.status == "awaiting_jarvis_synthesis"
    assert response.assigned_agents == [AgentId.STRATEGOS, AgentId.SECURITY]
    assert len(response.results) == 2
    assert all(result.run_id == response.run_id for result in response.results)
    assert "commercial strategist" in provider.system_prompts[0][1].lower()
    assert "least privilege" in provider.system_prompts[1][1].lower()

def test_all_seven_agents_have_distinct_nonempty_system_instructions():
    assert len(AGENTS) == 7
    assert len({agent.id for agent in AGENTS}) == 7
    assert all(len(agent.instructions) > 100 for agent in AGENTS)
    assert "explicit user approval" in next(a.instructions for a in AGENTS if a.id == AgentId.JARVIS).instructions.lower()

@pytest.mark.asyncio
async def test_missing_adapter_blocks_instead_of_faking():
    with pytest.raises(ProviderNotConfigured):
        await AgentOrchestrator().run(RunRequest(objective="Analyse the plan", agents=[AgentId.TAX_EATER]))

@pytest.mark.asyncio
async def test_sequential_agents_receive_persisted_handoffs_and_jarvis_synthesizes(tmp_path):
    provider = FakeProvider()
    store = EventStore(str(tmp_path / "handoff.sqlite3"))
    orchestrator = AgentOrchestrator({AgentId.STRATEGOS: provider, AgentId.SECURITY: provider, AgentId.JARVIS: provider}, store=store)
    response = await orchestrator.run(RunRequest(objective="Assess the RAO rollout", agents=[AgentId.STRATEGOS, AgentId.SECURITY]), run_id="handoff-run")
    assert response.status == "completed"
    assert response.synthesis.startswith("Master coordinator and final synthesis.")
    assert len(response.messages) == 1
    assert response.messages[0].from_agent == AgentId.STRATEGOS
    assert response.messages[0].to_agent == AgentId.SECURITY
    history = store.get_run("handoff-run")
    assert len(history["messages"]) == 1
    assert history["run"]["status"] == "completed"
    jarvis_results = [row for row in history["results"] if row["agent_id"] == "JARVIS"]
    assert len(jarvis_results) == 1

class FailingProvider:
    provider_name = "test-failure"
    async def execute(self, task, system_role):
        raise RuntimeError("private provider diagnostic")

@pytest.mark.asyncio
async def test_provider_failure_marks_run_error_and_identifies_failing_agent(tmp_path):
    store = EventStore(str(tmp_path / "failure.sqlite3"))
    orchestrator = AgentOrchestrator({AgentId.STRATEGOS: FailingProvider()}, store=store)
    with pytest.raises(RuntimeError):
        await orchestrator.run(RunRequest(objective="Test failure handling", agents=[AgentId.STRATEGOS]), run_id="test-run-failure")
    history = store.get_run("test-run-failure")
    assert history["run"]["status"] == "error"
    errors = [row["payload"] for row in history["events"] if row["payload"]["status"] == AgentStatus.ERROR.value]
    assert len(errors) == 1
    assert errors[0]["agent_id"] == AgentId.STRATEGOS.value
    assert "private provider diagnostic" not in errors[0]["detail"]
