import pytest
from app.orchestrator import AgentOrchestrator
from app.persistence import EventStore
from app.providers.base import ProviderNotConfigured
from app.schemas import AgentId, AgentResult, AgentStatus, RunRequest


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



class FailingProvider:
    provider_name = "test-failure"

    async def execute(self, task, system_role):
        raise RuntimeError("private provider diagnostic")


@pytest.mark.asyncio
async def test_provider_failure_marks_run_error_and_identifies_failing_agent(tmp_path):
    store = EventStore(str(tmp_path / "failure.sqlite3"))
    orchestrator = AgentOrchestrator(
        {AgentId.STRATEGOS: FailingProvider()},
        store=store,
    )

    with pytest.raises(RuntimeError):
        await orchestrator.run(
            RunRequest(objective="Test failure handling", agents=[AgentId.STRATEGOS])
        )

    history = store.get_run(
        next(iter([row["run_id"] for row in store.get_run.__self__._connect().execute("SELECT run_id FROM runs")]))
    )
    assert history["run"]["status"] == "error"
    errors = [row["payload"] for row in history["events"] if row["payload"]["status"] == AgentStatus.ERROR.value]
    assert len(errors) == 1
    assert errors[0]["agent_id"] == AgentId.STRATEGOS.value
    assert "private provider diagnostic" not in errors[0]["detail"]
