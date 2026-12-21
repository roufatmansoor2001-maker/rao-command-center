import json

import httpx
import pytest
from pydantic import ValidationError

from app.providers.http_models import HttpModelProvider
from app.schemas import AgentId, AgentTask


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("provider", "expected_url", "expected_header", "expected_value"),
    [
        ("openai", "https://api.openai.com/v1/chat/completions", "authorization", "Bearer test-secret"),
        ("openai_compatible", "https://gateway.example/v1/chat/completions", "authorization", "Bearer test-secret"),
        ("anthropic", "https://api.anthropic.com/v1/messages", "x-api-key", "test-secret"),
        ("gemini", "https://generativelanguage.googleapis.com/v1beta/models/test-model:generateContent", "x-goog-api-key", "test-secret"),
    ],
)
async def test_provider_adapters_keep_keys_in_headers_and_validate_output(
    monkeypatch, provider, expected_url, expected_header, expected_value
):
    requests = []
    output = {
        "summary": "Έλεγχος ολοκληρώθηκε",
        "findings": ["Εύρημα Α"],
        "evidence": ["Τεκμήριο 1"],
        "risks": ["Κίνδυνος Β"],
        "confidence": 0.85,
        "questions": ["Χρειάζεται επιβεβαίωση"],
    }

    if provider == "openai_compatible":
        monkeypatch.setenv("OPENAI_COMPATIBLE_BASE_URL", expected_url)

    async def handler(request):
        requests.append(request)
        if provider in {"openai", "openai_compatible"}:
            body = {"choices": [{"message": {"content": json.dumps(output, ensure_ascii=False)}}]}
        elif provider == "anthropic":
            body = {"content": [{"type": "text", "text": json.dumps(output, ensure_ascii=False)}]}
        else:
            body = {"candidates": [{"content": {"parts": [{"text": json.dumps(output, ensure_ascii=False)}]}}]}
        return httpx.Response(200, json=body)

    transport = httpx.MockTransport(handler)
    original_client = httpx.AsyncClient

    def mocked_client(*args, **kwargs):
        return original_client(*args, transport=transport, **kwargs)

    monkeypatch.setattr("app.providers.http_models.httpx.AsyncClient", mocked_client)
    task = AgentTask(
        run_id="provider-test-run",
        agent_id=AgentId.STRATEGOS,
        objective="Έλεγξε το επιχειρησιακό πλάνο",
    )
    result = await HttpModelProvider(provider, "test-secret", "test-model").execute(task, "Strategy")

    assert len(requests) == 1
    request = requests[0]
    assert str(request.url) == expected_url
    assert request.headers[expected_header] == expected_value
    assert "test-secret" not in str(request.url)
    assert result.summary == output["summary"]
    assert result.findings == output["findings"]
    assert result.confidence == 0.85


@pytest.mark.asyncio
async def test_openai_compatible_provider_supports_keyless_local_models(monkeypatch):
    monkeypatch.setenv("OPENAI_COMPATIBLE_BASE_URL", "http://127.0.0.1:11434/v1/chat/completions")
    monkeypatch.setenv("OPENAI_COMPATIBLE_MODEL", "qwen-local")
    monkeypatch.delenv("OPENAI_COMPATIBLE_API_KEY", raising=False)

    provider = HttpModelProvider.from_env("openai_compatible")

    assert provider is not None
    assert provider.api_key is None
    assert provider.model == "qwen-local"


@pytest.mark.asyncio
async def test_provider_rejects_malformed_or_unbounded_model_output(monkeypatch):
    async def handler(request):
        return httpx.Response(
            200,
            json={"choices": [{"message": {"content": json.dumps({
                "summary": "",
                "findings": "not-an-array",
                "confidence": 4.2,
            })}}]},
        )

    transport = httpx.MockTransport(handler)
    original_client = httpx.AsyncClient

    def mocked_client(*args, **kwargs):
        return original_client(*args, transport=transport, **kwargs)

    monkeypatch.setattr("app.providers.http_models.httpx.AsyncClient", mocked_client)
    task = AgentTask(
        run_id="provider-invalid-run",
        agent_id=AgentId.STRATEGOS,
        objective="Validate provider output",
    )

    with pytest.raises(ValidationError):
        await HttpModelProvider("openai", "test-secret", "test-model").execute(task, "Strategy")


@pytest.mark.asyncio
async def test_ollama_cloud_omits_unsupported_structured_output_flag(monkeypatch):
    requests = []
    output = {
        "summary": "Cloud adapter validated",
        "findings": ["JSON parsed locally"],
        "evidence": [],
        "risks": [],
        "confidence": 0.9,
        "questions": [],
    }

    async def handler(request):
        requests.append(request)
        return httpx.Response(200, json={
            "choices": [{"message": {"content": json.dumps(output)}}]
        })

    transport = httpx.MockTransport(handler)
    original_client = httpx.AsyncClient

    def mocked_client(*args, **kwargs):
        return original_client(*args, transport=transport, **kwargs)

    monkeypatch.setattr("app.providers.http_models.httpx.AsyncClient", mocked_client)
    monkeypatch.setenv("OPENAI_COMPATIBLE_BASE_URL", "https://ollama.com/v1/chat/completions")
    task = AgentTask(
        run_id="ollama-cloud-test-run",
        agent_id=AgentId.STRATEGOS,
        objective="Test Ollama Cloud compatibility",
    )

    result = await HttpModelProvider(
        "openai_compatible", "ollama-test-key", "gemma4:31b"
    ).execute(task, "Strategy")

    body = json.loads(requests[0].content)
    assert "response_format" not in body
    assert requests[0].headers["authorization"] == "Bearer ollama-test-key"
    assert result.summary == output["summary"]
