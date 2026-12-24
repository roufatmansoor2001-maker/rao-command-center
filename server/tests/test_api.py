import os

# Test client intentionally opts into development mode; hosted deployments default
# to production and must provide a bearer token before protected routes are served.
os.environ["RAO_ENV"] = "development"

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


def test_background_run_records_provider_error_without_faking_results():
    started = client.post(
        "/v1/runs/start",
        json={"objective": "Check a test operation", "agents": ["STRATEGOS"]},
    )
    assert started.status_code == 200
    run_id = started.json()["run_id"]

    history = client.get(f"/v1/runs/{run_id}")
    assert history.status_code == 200
    payload = history.json()
    assert payload["run"]["status"] == "error"
    assert payload["events"]
    assert payload["events"][-1]["payload"]["status"] == "error"
