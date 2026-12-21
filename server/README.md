# RAO JARVIS Agent Runtime — foundation

This is an isolated backend foundation for the existing RAO Command Center. It does not replace the static frontend and is not deployed.

## Current guarantees
- Preserves the existing seven agent IDs and role descriptions.
- Defines typed task, message, result, event, and run contracts.
- Provides an explicit adapter interface for future OpenAI, Anthropic, Google, and local-model providers.
- Does not return fabricated AI answers: without a configured provider, `POST /v1/runs` returns HTTP 503 with `provider_not_configured`.
- Keeps provider credentials server-side. No secrets belong in GitHub or browser code.

## Run locally
Requires Python 3.11+.

```bash
cd server
python -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
uvicorn app.main:app --reload
```

Open `/health`, `/v1/agents`, and `/docs`.

## Provider setup
No provider is enabled by default. Implement a `ProviderAdapter` in `app/providers/`, configure credentials in the deployment platform's secret manager, then inject the adapter into the application at startup. Never commit API keys.

## Current limitations
- This is a contract and orchestration foundation, not a production-ready deployment.
- No persistent database, distributed queue, authentication, rate limiting, billing controls, or provider adapters are included yet.
- The in-memory event lifecycle is process-local and intended for development/tests only.
- The frontend is not yet connected to this backend.
- No external actions (calls, messages, payments, publishing) are implemented.

## Safety gates before production
Add authentication/authorization, per-user cost ceilings, rate limits, encrypted persistence, retention controls, structured audit logging, PII minimization, approval enforcement, provider-specific privacy review, and end-to-end iPhone Safari tests before exposing this service publicly.
