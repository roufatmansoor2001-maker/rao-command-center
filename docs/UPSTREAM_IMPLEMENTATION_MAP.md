# Upstream implementation map — RAO JARVIS

Research date: 2026-12-21

This project should reuse proven open-source implementations where practical, rather than inventing a new framework. The following upstream projects were inspected. No third-party source files have been copied into this repository yet; this document records the selected architecture and the licensing/provenance checks before any port.

## Primary UI reference: Hermes Studio

- Repository: https://github.com/JPeetz/Hermes-Studio
- License: MIT (verified in upstream LICENSE).
- README describes a self-hosted React/TypeScript workspace with multi-agent crews, parallel dispatch, live SSE activity, per-agent status, visual DAG workflow builder, agent library, audit trail, approvals, cost tracking, session persistence, and mobile-first PWA.
- Most relevant patterns to port/adapt:
  - Agent crew/member cards and agent avatar/status components.
  - Crew orchestration and task assignment model.
  - Live activity stream / status lifecycle.
  - Workflow DAG model for parallel + sequential work.
  - Approval queue, audit trail, and usage/cost visibility.
- Important incompatibility: Hermes Studio is a complete React + Node application designed to connect to the Hermes Agent gateway. RAO is currently a static GitHub Pages HTML/JS application. Copying its UI files alone would not produce a working system; it requires a controlled React app migration or a carefully isolated frontend rebuild plus a real backend gateway.
- Upstream links:
  - https://github.com/JPeetz/Hermes-Studio
  - https://github.com/JPeetz/Hermes-Studio/blob/main/src/components/agent-avatar.tsx
  - https://github.com/JPeetz/Hermes-Studio/blob/main/src/components/agent-card.tsx
  - https://github.com/JPeetz/Hermes-Studio/blob/main/src/components/agent-status-strip.tsx
  - https://github.com/JPeetz/Hermes-Studio/blob/main/LICENSE

## Primary orchestration reference: OpenAI Agents SDK

- Repository: https://github.com/openai/openai-agents-python
- License: MIT.
- Official framework supports specialist agents, handoffs, agents-as-tools, guardrails, human-in-the-loop, sessions, tracing, and voice pipelines/realtime agents.
- Reuse its orchestration and voice examples rather than maintaining a custom model-call loop where its abstractions fit.
- It is not a magic subscription bridge: a provider API key and usage billing are separate from a ChatGPT subscription. No API key has been configured.
- Links:
  - https://github.com/openai/openai-agents-python
  - https://github.com/openai/openai-agents-python/tree/main/examples
  - https://openai.github.io/openai-agents-python/

## Secondary assistant reference: Ciel

- Repository: https://github.com/NisargChavan/Ciel
- README describes a React UI + FastAPI backend, browser microphone STT, queued TTS, memory, web research, and a unified routing layer.
- Relevant patterns: browser voice queue, research pipeline, conversation memory, and REST/WebSocket separation.
- Not selected as the core because its local control agent targets Windows and its described voice providers/configuration require external keys.

## Secondary operations reference: Agent Dashboard

- Repository: https://github.com/dustinblack/agent-dashboard
- License: Apache-2.0 (verified in repository metadata).
- Relevant patterns: React + FastAPI + Socket.IO, live telemetry, session status, extensible agent profiles, cost tracking, and mobile-responsive dashboard.
- Not selected as the main UI because it focuses on coding-agent terminal sessions rather than a personal business command center.


## JARVIS-specific runtime reference: Jarvis Live

- Repository: https://github.com/samukbg/Jarvis-Live
- License: MIT (upstream LICENSE inspected; copyright notice: Samuel Gomes, 2026).
- README describes a self-hosted, real-time voice JARVIS with live progress, agent delegation to Claude Code, Codex, Gemini, Nous Hermes and OpenClaw, local Ollama support, and a multi-agent orchestrator that can split tasks across agents.
- Useful patterns for RAO: master-to-specialist delegation, provider/CLI capability detection, visible task progress, read-back of completed work, local-first execution, and clear separation between voice runtime and task-execution agents.
- Not copied wholesale: upstream is a React 19 + Node.js 20+ self-hosted application, and its Gemini Live / agent CLI integrations have separate runtime and credential requirements. RAO retains its current HTML/JS interface and backend boundary.
- No Jarvis Live source files have been copied into RAO. The RAO particle constellation is original code using the existing seven RAO agent identities; it deliberately labels the runtime as not connected rather than simulating agent execution.
- Upstream: https://github.com/samukbg/Jarvis-Live and https://github.com/samukbg/Jarvis-Live/blob/main/LICENSE

## Current RAO frontend adaptation

- jarvis-agent-constellation.js adds the original RAO seven-core visual constellation, distinct agent colors, accessible selection, and links each specialist to the existing AI Council selector.
- The JARVIS core state (Listening / Processing / Responding) is reflected on the master tile. Specialist tiles remain in standby until a real backend run reports activity.
- index.html loads this module after the existing HUD. Existing tasks, notes, finance records, rider records, and agent identities are not replaced.
- The constellation is the frontend visual/selection layer; `jarvis-runtime-bridge.js` separately connects the AI Council to the backend run endpoints and reflects real persisted agent events. Live updates currently use polling, not SSE/WebSocket. Distinct per-agent speech voices are not implemented.

## RAO adaptation rules

1. Preserve the existing RAO agent identities and the user's saved tasks/data; map them into any new UI by stable IDs.
2. Keep JARVIS as the master coordinator and preserve specialist responsibilities.
3. Build the dashboard from the Hermes Studio crew/status/workflow patterns, but retain RAO branding and the particle-core visual direction.
4. Use a proven agent runtime for real handoffs, structured outputs, guardrails, sessions, and tracing.
5. Keep provider keys server-side; never put secrets in GitHub Pages or browser JS.
6. No paid provider activation, API calls, external messages, or deployment without explicit user approval.
7. Do not copy a large upstream application wholesale without its backend dependency, license notices, security model, and dependency review.


## Live runtime bridge (UI integration)
- `jarvis-runtime-bridge.js` adds a backend URL and optional bearer-token field to the AI Council, plus an explicit connection check and multi-agent run action.
- The API token is held only in page memory and is not written to localStorage or the repository. Model provider keys are server-side environment variables only.
- The bridge calls `GET /health` and `POST /v1/runs`, then renders actual specialist summaries, findings, risks, questions, persisted handoffs and JARVIS synthesis when available.
- It starts background runs through `POST /v1/runs/start` and polls `GET /v1/runs/{run_id}` for persisted events/results. The constellation reflects actual queued/running/completed/error states while the sequential agents execute. This is polling, not SSE/WebSocket streaming.
- FastAPI CORS is restricted by `RAO_ALLOWED_ORIGINS`, defaulting to the RAO GitHub Pages origin and local development origins. Set the exact production origin(s) when deploying.
- The runtime is not deployed. A private backend URL, `RAO_API_TOKEN`, provider selections and provider credentials still need owner-controlled configuration. No keys or paid provider requests were added.
