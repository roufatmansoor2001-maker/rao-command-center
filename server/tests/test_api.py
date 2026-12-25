import os

# Test client intentionally opts into development mode; hosted deployments default
# to production and must provide a bearer token before protected routes are served.
os.environ["RAO_ENV"] = "development"

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app, base_url="https://testserver")


def test_health_is_explicit_about_unconfigured_providers():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["configured_agent_providers"] == 0
    assert response.json()["authentication"] == "disabled_development"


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
        json={"objective": "Πάρ’ το στο Rao Command Center και ετοίμασέ το: Review a proposed fleet partnership"},
    )
    assert response.status_code == 503
    detail = response.json()["detail"]
    assert detail["code"] == "provider_not_configured"
    assert "server-side environment secrets" in detail["next_step"]


def test_background_run_refuses_to_queue_when_provider_is_missing():
    response = client.post(
        "/v1/runs/start",
        json={"objective": "Πάρ’ το στο Rao Command Center και ετοίμασέ το: Check a test operation", "agents": ["STRATEGOS"]},
    )
    assert response.status_code == 503
    assert response.json()["detail"]["code"] == "provider_not_configured"


def test_health_does_not_mislabel_production_auth_as_development(monkeypatch):
    monkeypatch.setenv("RAO_ENV", "production")
    monkeypatch.delenv("RAO_API_TOKEN", raising=False)
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["authentication"] == "misconfigured"


def test_run_rejects_context_larger_than_48_kb():
    response = client.post(
        "/v1/runs",
        json={"objective": "Πάρ’ το στο Rao Command Center και ετοίμασέ το: Validate bounded input", "context": {"payload": "x" * 49_000}},
    )
    assert response.status_code == 422


def test_run_rejects_more_than_seven_agent_ids():
    response = client.post(
        "/v1/runs",
        json={
            "objective": "Πάρ’ το στο Rao Command Center και ετοίμασέ το: Validate agent selection",
            "agents": ["JARVIS", "STRATEGOS", "DEVILS_ADVOCATE", "TAX_EATER",
                       "MONEY_MANAGER", "PROFIT_HUNTER", "SECURITY", "JARVIS"],
        },
    )
    assert response.status_code == 422



def test_dashboard_login_issues_short_lived_session(monkeypatch):
    monkeypatch.setenv("RAO_API_TOKEN", "test-master-secret")
    monkeypatch.setenv("RAO_DASHBOARD_PASSWORD", "test-dashboard-password")
    origin = "https://roufatmansoor2001-maker.github.io"
    response = client.post(
        "/auth/login",
        headers={"Origin": origin},
        json={"password": "test-dashboard-password"},
    )
    assert response.status_code == 200
    assert response.json() == {"authenticated": True, "expires_in": 28800}
    assert "session_token" not in response.json()
    protected = client.get(
        "/v1/agents",
        headers={"Origin": origin},
        cookies=response.cookies,
    )
    assert protected.status_code == 200


def test_dashboard_login_rejects_untrusted_origin(monkeypatch):
    monkeypatch.setenv("RAO_API_TOKEN", "test-master-secret")
    monkeypatch.setenv("RAO_DASHBOARD_PASSWORD", "test-dashboard-password")
    response = client.post(
        "/auth/login",
        headers={"Origin": "https://evil.example"},
        json={"password": "test-dashboard-password"},
    )
    assert response.status_code == 403


def test_chat_is_honest_when_jarvis_provider_is_missing():
    response = client.post("/v1/chat", json={"message": "Καλησπέρα"})
    assert response.status_code == 503
    assert response.json()["detail"]["code"] == "jarvis_provider_not_configured"



def test_fish_audio_is_disabled_even_if_a_key_is_configured(monkeypatch):
    # The zero-cost policy must prevent upstream calls regardless of environment.
    monkeypatch.setenv("FISH_API_KEY", "test-key-must-never-be-used")
    response = client.post("/v1/speech", json={"text": "Καλησπέρα, είμαι ο JARVIS."})
    assert response.status_code == 503
    assert response.json()["detail"]["code"] == "paid_or_metered_tts_disabled"


def test_dashboard_login_rate_limits_repeated_failures(monkeypatch):
    from app import main
    main._login_attempts.clear()
    monkeypatch.setenv("RAO_API_TOKEN", "test-master-secret")
    monkeypatch.setenv("RAO_DASHBOARD_PASSWORD", "test-dashboard-password")
    origin = "https://roufatmansoor2001-maker.github.io"
    for _ in range(5):
        response = client.post("/auth/login", headers={"Origin": origin}, json={"password": "wrong"})
        assert response.status_code == 401
    blocked = client.post("/auth/login", headers={"Origin": origin}, json={"password": "test-dashboard-password"})
    assert blocked.status_code == 429
    main._login_attempts.clear()



def test_personal_jarvis_never_falls_back_to_render_or_browser_session_token():
    from pathlib import Path

    repository_root = Path(__file__).resolve().parents[2]
    frontend = (repository_root / "index.html").read_text(encoding="utf-8")
    assert "rao-ai-lab.onrender.com" not in frontend
    assert "remoteJarvisChat" not in frontend
    assert "session_token" not in frontend



def test_council_rejects_task_without_explicit_handoff_phrase():
    response = client.post(
        "/v1/runs",
        json={"objective": "Analyze this personal conversation", "agents": ["STRATEGOS"]},
    )
    assert response.status_code == 422
    assert "RAO Council requires the explicit handoff phrase" in response.text


def test_council_rejects_handoff_phrase_without_task_details():
    response = client.post(
        "/v1/runs",
        json={"objective": "Πάρ’ το στο Rao Command Center και ετοίμασέ το", "agents": ["STRATEGOS"]},
    )
    assert response.status_code == 422
    assert "Add the task details" in response.text
