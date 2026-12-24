# Anthropic / Claude provider in RAO JARVIS

## Current implementation

The RAO runtime already has a native Anthropic Messages API adapter in
`server/app/providers/http_models.py`. It is selected with
`RAO_AGENT_PROVIDER_<AGENT>=anthropic`; no separate Claude FastAPI router,
Anthropic SDK dependency, or second orchestrator is required.

The adapter uses the existing shared `AgentTask` / `AgentResult` contract,
validates model output before it is persisted, and keeps the API key in the
server-side `x-api-key` header. The existing provider-adapter tests include
a mocked Anthropic response and verify the key is sent in a header, not URL.

## Configuration contract

Set these only in the Render service's Environment settings, never in the
frontend or repository:

- `RAO_AGENT_PROVIDER_<AGENT>`: `anthropic`
- `ANTHROPIC_MODEL`: exact model identifier currently enabled for the API account
- `ANTHROPIC_API_KEY`: secret key, only if the account is legitimately
  authorized to use the API and the owner has approved any applicable cost

Replace `<AGENT>` with an existing agent ID, for example `STRATEGOS`,
`DEVILS_ADVOCATE`, or `JARVIS`. Do not configure any provider until the
account's eligibility, pricing, retention terms, and authorization have been
checked. A Claude chat subscription is not itself proof of API access.

## Cost and data safeguards

- The runtime does not provide a Claude-specific dry-run mode. Do not set a
  provider assignment and key expecting a no-cost test: a configured run can
  make a billable API request.
- Do not add a key or enable a paid provider without explicit approval.
- Never paste secrets into ChatGPT, GitHub source, issue comments, or frontend
  JavaScript.
- Use only synthetic test content until provider privacy terms and data
  handling are approved.
- Keep the existing RAO bearer-token authentication enabled. Do not expose
  internal endpoints publicly without authentication.
- Do not treat a model's `needs_human_approval` field as an enforcement
  mechanism; the application must enforce approval before consequential actions.

## Why the standalone Claude ZIP is not installed

The supplied ZIP duplicates functionality already present in the shared
provider adapter and introduces a separate router, separate settings, and
in-memory per-process cost counters. Its pinned FastAPI/Pydantic versions
also conflict with the project's dependency ranges. Integrating it as-is
would create two competing provider paths rather than one coordinated
multi-agent runtime.

The recommended approach is to keep one provider-neutral orchestrator and
add providers through the existing adapter contract, with shared tests and
explicit configuration.
