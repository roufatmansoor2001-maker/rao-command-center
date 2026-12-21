# RAO JARVIS Agent Runtime

Private backend for the existing RAO Command Center.

## What is implemented
- Stable seven-agent roster and typed task, message, result, event and run contracts.
- Sequential specialist orchestration. Each specialist receives the preceding specialist's findings through persisted handoff messages.
- SQLite persistence for runs, events, messages and results (single-instance development foundation).
- Optional JARVIS synthesis provider after specialist results.
- Server-side HTTP adapters for OpenAI, Anthropic, Gemini, and any OpenAI-compatible endpoint (including self-hosted Ollama or a separately hosted gateway).
- Bearer-token authentication when `RAO_API_TOKEN` is set; production mode refuses to serve protected routes without it.
- Restricted CORS using `RAO_ALLOWED_ORIGINS`.
- `GET /health`, `GET /v1/agents`, `POST /v1/runs`, `POST /v1/runs/start`, and `GET /v1/runs/{run_id}`.

## Run locally
Requires Python 3.11+.

```bash
cd server
python -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
uvicorn app.main:app --reload
```

Open `http://127.0.0.1:8000/health` and `http://127.0.0.1:8000/docs`.

## Provider configuration

Configure each agent independently using server-side environment variables.

### OpenAI-compatible endpoint (Ollama, LM Studio, or a gateway)
```bash
export RAO_AGENT_PROVIDER_STRATEGOS=openai_compatible
export OPENAI_COMPATIBLE_BASE_URL=http://127.0.0.1:11434/v1/chat/completions
export OPENAI_COMPATIBLE_MODEL=your-installed-model
# API key is optional for local Ollama; set it for gateways that require one.
export OPENAI_COMPATIBLE_API_KEY=
```

For a hosted gateway, set `OPENAI_COMPATIBLE_BASE_URL` to its HTTPS chat-completions endpoint and `OPENAI_COMPATIBLE_API_KEY` as a server-side secret. Do not expose keys in the browser or repository.

### Hosted vendor adapters
```bash
export RAO_AGENT_PROVIDER_JARVIS=openai
export OPENAI_API_KEY=...
export OPENAI_MODEL=...
export RAO_AGENT_PROVIDER_PROFIT_HUNTER=anthropic
export ANTHROPIC_API_KEY=...
export ANTHROPIC_MODEL=...
export RAO_AGENT_PROVIDER_SECURITY=gemini
export GEMINI_API_KEY=...
export GEMINI_MODEL=...
```

These examples do not authorize or recommend paid usage. Check each provider's quotas and terms before use. Free tiers are not unlimited or guaranteed.

## Deployment and persistence warning
The current SQLite store is suitable only for local development or a single-instance test with a genuinely persistent disk. Many free hosting plans use ephemeral filesystems, sleep when idle, and/or restart services; SQLite data can be lost. Do not use an ephemeral free web service as the durable production backend. Before production, move persistence to a durable database with backups, retention controls, rate limits, per-agent/provider spend limits, structured audit logging, PII minimization and robust failure recovery.

FreeLLMAPI is a separate open-source project whose own README says it is for personal experimentation and learning, not production. Do not rely on it as the production inference substrate for a business. Its provider free tiers also have changing quotas, variable latency, no SLA and can fall back to weaker models as caps are reached. Read and comply with each upstream provider's terms.

## Security and remaining work
- For a deployed service, set a strong random `RAO_API_TOKEN`, restrict `RAO_ALLOWED_ORIGINS` to exact trusted origins, and use HTTPS.
- Provider adapters need integration tests against the selected models and their current API schemas.
- Full browser/device and end-to-end deployment tests have not yet been completed.
- No payment, messaging, phone call, publishing or other external action is implemented. Human approval remains mandatory for any future consequential action.
