# RAO JARVIS Agent Runtime

Private backend for the existing RAO Command Center. It is not deployed by this repository change.

## What is implemented
- Stable seven-agent roster and typed task, message, result, event and run contracts.
- Sequential specialist orchestration. Each specialist receives the preceding specialist's findings through persisted handoff messages.
- SQLite persistence for runs, events, messages and results (single-instance development foundation).
- Optional JARVIS synthesis provider after specialist results.
- Server-side HTTP adapters for OpenAI, Anthropic, Gemini, and OpenAI-compatible endpoints (including local Ollama or a separately hosted compatible gateway).
- Bearer-token authentication when `RAO_API_TOKEN` is set; production mode refuses to start serving protected routes without it.
- Restricted CORS using `RAO_ALLOWED_ORIGINS`.
- `GET /health`, `GET /v1/agents`, `POST /v1/runs` (synchronous), `POST /v1/runs/start` (background), and `GET /v1/runs/{run_id}` (polling history).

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
Configure each agent independently using server-side environment variables. For local Ollama, set `RAO_AGENT_PROVIDER_STRATEGOS=openai_compatible`, `OPENAI_COMPATIBLE_BASE_URL=http://127.0.0.1:11434/v1/chat/completions`, and `OPENAI_COMPATIBLE_MODEL` to an installed model. The API key is optional for local Ollama. For hosted compatible endpoints, set `OPENAI_COMPATIBLE_BASE_URL` and `OPENAI_COMPATIBLE_API_KEY` as server-side values. Example only:

```bash
export RAO_AGENT_PROVIDER_STRATEGOS=openai
export RAO_AGENT_PROVIDER_PROFIT_HUNTER=anthropic
export RAO_AGENT_PROVIDER_JARVIS=openai
export OPENAI_API_KEY=...
export OPENAI_MODEL=...
export ANTHROPIC_API_KEY=...
export ANTHROPIC_MODEL=...
export RAO_API_TOKEN=...
export RAO_ENV=production
export RAO_ALLOWED_ORIGINS=https://roufatmansoor2001-maker.github.io
```

The example above is not a recommendation to purchase or enable providers. Provider API usage may incur separate charges. Do not put credentials in the frontend, GitHub, screenshots, or chat. No provider is configured by default. Without a provider for every selected specialist, `POST /v1/runs` returns HTTP 503 rather than inventing an answer.

For local development, leave `RAO_ENV` unset and use the local development origin. For a deployed service, set a strong random `RAO_API_TOKEN`, restrict `RAO_ALLOWED_ORIGINS` to exact trusted origins, and use HTTPS.

## Important limitations before production
- The UI uses a background-run endpoint and polls persisted events for mid-run progress. SSE/WebSocket streaming is not implemented yet.
- SQLite is suitable only for a single-instance foundation; production hosting needs durable encrypted storage, backups and retention controls.
- Add rate limiting, per-agent/provider spend limits, structured audit logging, PII minimization and robust failure recovery before wider exposure.
- Provider adapters need integration tests against the selected models and their current API schemas.
- Full browser/device and end-to-end deployment tests have not yet been completed.
- No payment, messaging, phone call, publishing or other external action is implemented. Human approval remains mandatory for any future consequential action.
