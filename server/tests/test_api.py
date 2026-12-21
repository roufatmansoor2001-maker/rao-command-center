from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_is_explicit_about_unconfigured_providers():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["configured_agent_providers"] == 0


def test_roster_preserves_existing_agent_names():
    response = client.get("/v1/agents")
    assert response.status_code == 200
    assert [agent["name"] for agent in response.json()["agents"]] == [
        "JARVIS", "STRATEGOS", "DEVIL’S ADVOCATE", "TAX EATER",
        "MONEY MANAGER", "PROFIT HUNTER", "SECURITY",
    ]


def test_run_does_not_fake_an_answer_without_provider():
    response = client.post(
        "/v1/runs",
        json={"objective": "Review a proposed fleet partnership"},
    )
    assert response.status_code == 503
    detail = response.json()["detail"]
    assert detail["code"] == "provider_not_configured"
    assert "server-side environment secrets" in detail["next_step"]
