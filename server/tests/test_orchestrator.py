import pytest
from app.orchestrator import AgentOrchestrator
from app.providers.base import ProviderNotConfigured
from app.schemas import AgentId, AgentResult, RunRequest


class FakeProvider:
    provider_name = "test-only"

    async def execute(self, task, system_role):
        return AgentResult(run_id=task.run_id, task_id=task.task_id, agent_id=task.agent_id,
                           summary=f"Test result for {system_role}", confidence=0.5)


@pytest.mark.asyncio
async def test_dispatches_real_tasks_to_selected_adapters():
    provider = FakeProvider()
    orchestrator = AgentOrchestrator({AgentId.STRATEGOS: provider, AgentId.SECURITY: provider})
    response = await orchestrator.run(RunRequest(objective="Review the rollout",
        agents=[AgentId.STRATEGOS, AgentId.SECURITY]))
    assert response.status == "awaiting_jarvis_synthesis"
    assert response.assigned_agents == [AgentId.STRATEGOS, AgentId.SECURITY]
    assert len(response.results) == 2
    assert all(result.run_id == response.run_id for result in response.results)


@pytest.mark.asyncio
async def test_missing_adapter_blocks_instead_of_faking():
    with pytest.raises(ProviderNotConfigured):
        await AgentOrchestrator().run(RunRequest(objective="Analyse the plan", agents=[AgentId.TAX_EATER]))
