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

## RAO adaptation rules

1. Preserve the existing RAO agent identities and the user's saved tasks/data; map them into any new UI by stable IDs.
2. Keep JARVIS as the master coordinator and preserve specialist responsibilities.
3. Build the dashboard from the Hermes Studio crew/status/workflow patterns, but retain RAO branding and the particle-core visual direction.
4. Use a proven agent runtime for real handoffs, structured outputs, guardrails, sessions, and tracing.
5. Keep provider keys server-side; never put secrets in GitHub Pages or browser JS.
6. No paid provider activation, API calls, external messages, or deployment without explicit user approval.
7. Do not copy a large upstream application wholesale without its backend dependency, license notices, security model, and dependency review.
