from app.persistence import EventStore
from app.schemas import AgentEvent, AgentId, AgentMessage, AgentResult, AgentStatus


def test_event_store_persists_run_events_messages_and_results(tmp_path):
    store = EventStore(str(tmp_path / "test.sqlite3"))
    store.start_run("run-1", "Check the plan")
    store.add_event(AgentEvent(run_id="run-1", agent_id=AgentId.STRATEGOS,
                               status=AgentStatus.RUNNING))
    store.add_message(AgentMessage(run_id="run-1", from_agent=AgentId.STRATEGOS,
                                   to_agent=AgentId.DEVILS_ADVOCATE,
                                   content="Challenge these assumptions"))
    store.add_result(AgentResult(run_id="run-1", task_id="task-1",
                                 agent_id=AgentId.STRATEGOS, summary="Plan checked",
                                 confidence=0.8))
    store.finish_run("run-1", "completed")
    result = store.get_run("run-1")
    assert result["run"]["status"] == "completed"
    assert len(result["events"]) == 1
    assert len(result["messages"]) == 1
    assert len(result["results"]) == 1
