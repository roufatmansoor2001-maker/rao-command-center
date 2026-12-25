# RAO JARVIS Agent Runtime

Private backend for the RAO Command Center. The service is deployed on Render; the provider registry is live, while model execution remains disabled until approved provider configuration is supplied.

## What is implemented
- Stable seven-agent roster and typed task, message, result, event and run contracts.
- Sequential specialist orchestration. Each specialist receives the preceding specialist's findings through persisted handoff messages.
- SQLite persistence for runs, events, messages and results (single-instance development foundation).
- Optional JARVIS synthesis provider after specialist results.
- Server-side adapters for Anthropic Claude API, Google Gemini, OpenAI, and independently configured OpenAI-compatible providers such as Groq, OpenRouter, local Ollama, Cloudflare Workers AI gateways, Mistral-compatible endpoints and other compatible services.
- Each agent can use a different provider, endpoint, model and server-side key.
- Health endpoint reports which provider is actually configured for each agent.
- Bearer-token authentication when `RAO_API_TOKEN` is set; hosted/default mode requires the token before protected routes are served. Only explicit `RAO_ENV=development` disables auth for local development.
- Restricted CORS using `RAO_ALLOWED_ORIGINS`.
- `GET /health`, `GET /v1/agents`, `POST /v1/runs` (synchronous), `POST /v1/runs/start` (background), and `GET /v1/runs/{run_id}` (polling history).

## Run locally
Requires Python 3.11+.

```bash
cd server
python -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
RAO_ENV=development uvicorn app.main:app --reload
```

Open `http://127.0.0.1:8000/health` and `http://127.0.0.1:8000/docs`.

## Current deployment status (2026-12-25)

- The backend is deployed at `https://rao-ai-lab.onrender.com`; `/health` returns HTTP 200. GitHub Pages serves the connected Command Center frontend.
- The frontend runtime bridge defaults to this backend and only sends the bearer token to this exact HTTPS origin.
- The provider registry is deployed, but no model provider is currently configured in the Render environment. The health endpoint therefore reports `not_configured` for every agent. Real model calls and inter-agent handoffs are not yet active. Both synchronous and background run endpoints now reject unavailable agents before creating or acknowledging a run.
- Configure only provider credentials that are legitimately available to the account owner, after checking age eligibility, current terms, privacy, quotas and costs. Never put keys in the frontend or GitHub.
- The uploaded Claude ZIP is not part of the production runtime. Its separate FastAPI router duplicates the existing Anthropic adapter, introduces a second token system and an in-memory spend counter that resets on restart. Do not install it alongside the current provider router. Claude support already exists through the shared provider adapter; the ZIP is retained only as an unintegrated reference.

## Independent provider configuration

Set the provider for each agent with `RAO_AGENT_PROVIDER_<AGENT>`. For compatible providers, use the matching `RAO_PROVIDER_<PROVIDER>_MODEL`, `RAO_PROVIDER_<PROVIDER>_BASE_URL`, and `RAO_PROVIDER_<PROVIDER>_API_KEY` server-side variables.

Example only — values below are illustrative and do not activate any provider:

```bash
# Assign different providers to different specialists
export RAO_AGENT_PROVIDER_JARVIS=gemini
export RAO_AGENT_PROVIDER_STRATEGOS=groq
export RAO_AGENT_PROVIDER_DEVILS_ADVOCATE=anthropic
export RAO_AGENT_PROVIDER_TAX_EATER=ollama
export RAO_AGENT_PROVIDER_MONEY_MANAGER=openrouter
export RAO_AGENT_PROVIDER_PROFIT_HUNTER=groq
export RAO_AGENT_PROVIDER_SECURITY=ollama

# Gemini (direct API adapter)
export GEMINI_API_KEY=...
export GEMINI_MODEL=...

# Claude API (Anthropic adapter; API use is generally paid)
export ANTHROPIC_API_KEY=...
export ANTHROPIC_MODEL=...

# Groq (OpenAI-compatible)
export RAO_PROVIDER_GROQ_BASE_URL=https://api.groq.com/openai/v1/chat/completions
export RAO_PROVIDER_GROQ_API_KEY=...
export RAO_PROVIDER_GROQ_MODEL=...

# OpenRouter (use an explicitly free model ID to keep inference at zero cost)
export RAO_PROVIDER_OPENROUTER_BASE_URL=https://openrouter.ai/api/v1/chat/completions
export RAO_PROVIDER_OPENROUTER_API_KEY=...
export RAO_PROVIDER_OPENROUTER_MODEL=openrouter/free

# Local Ollama — no hosted API key or per-token charge
export RAO_PROVIDER_OLLAMA_BASE_URL=http://127.0.0.1:11434/v1/chat/completions
export RAO_PROVIDER_OLLAMA_MODEL=...

# Protect the backend
export RAO_API_TOKEN=...
export RAO_ENV=production
export RAO_ALLOWED_ORIGINS=https://roufatmansoor2001-maker.github.io
```

For Google Gemini, Anthropic, and OpenAI, use their provider-specific `*_API_KEY` and `*_MODEL` variables. For local Ollama, the API key is intentionally optional. For hosted compatible providers, a server-side key is required.

## Free-first and no-surprise-billing policy
- Local Ollama is the preferred route for confidential company data when suitable local hardware is available.
- Gemini, Groq and OpenRouter may offer free access, but quotas, model availability, terms and data-use policies vary and can change. Verify the current account limits before use.
- For OpenRouter, use only a model explicitly marked free or the `openrouter/free` router. Do not configure paid fallback models.
- Claude API is supported technically but must not be described as a free API. Do not configure it unless an approved no-cost entitlement exists or the user explicitly approves the cost.
- There is no automatic fallback to an unconfigured provider. Provider errors, missing credentials and rate limits must remain visible; the runtime must never silently switch to a paid model.
- Free hosted services must not receive confidential Rao financial, employee, rider, customer, tax or banking data by default. Review data terms and use local/private inference for sensitive workflows.
- Never put credentials in the frontend, Git, screenshots, chat, or public repository files. Store them only in the backend host's encrypted secret manager.

## Important limitations before production
- This is a deployed provider registry/configuration foundation. Provider credentials still need to be configured outside GitHub.
- The UI uses a background-run endpoint and polls persisted events for mid-run progress. SSE/WebSocket streaming is not implemented yet.
- SQLite is currently configured for a single Render instance. On the Free plan its filesystem is ephemeral, so run history can be lost on restart/redeploy. Durable production history requires an explicitly provisioned persistent disk or managed database, plus backups and retention controls.
- Add rate limiting, per-agent/provider spend limits, structured audit logging, PII minimization and robust failure recovery before wider exposure.
- Provider adapters need integration tests against the selected models and their current API schemas.
- Full browser/device and end-to-end deployment tests have not yet been completed.
- No payment, messaging, phone call, publishing or other external action is implemented. Human approval remains mandatory for any future consequential action.

