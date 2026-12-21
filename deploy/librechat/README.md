# RAO JARVIS — LibreChat foundation

This branch pins the official LibreChat upstream as a Git submodule rather than copying and silently forking its source. That keeps upstream licensing and attribution visible and makes the exact source revision reproducible.

- Upstream: https://github.com/LibreChat-AI/LibreChat
- Pinned upstream commit: `f445c04b73675af84b80c66b4fa9c62a919620a8`
- Upstream license: MIT (retain the upstream LICENSE and notices)
- This is a foundation/integration branch, not a deployed service.

## Local preparation

Clone this branch with its submodule:

```bash
git clone --branch rebuild/librechat-foundation --recurse-submodules https://github.com/roufatmansoor2001-maker/rao-command-center.git
cd rao-command-center
./deploy/librechat/prepare.sh
```

The preparation script copies the RAO configuration into the upstream project and creates a local `.env` from the upstream example if one does not exist. It does not insert provider keys, publish the service, or start containers.

## Start locally

Requirements from the upstream Docker guide: Git, Docker, at least 1 GiB RAM and 1 vCPU. Docker Compose starts LibreChat plus its bundled MongoDB, Meilisearch, RAG API, and vector database services.

```bash
cd vendor/LibreChat
docker compose up -d
```

Then open `http://localhost:3080`. Follow the upstream setup to create the first account and configure an AI provider. LibreChat does not include its own model API key. A provider key is optional for preparing the app but required for hosted model calls.

## RAO agent roles

The prompt files in `agents/` are starter instructions for creating the seven RAO roles in LibreChat's Agent Builder. They are templates, not active agents until created and tested in the running instance.

## Security and cost boundaries

- Never commit `.env`, provider keys, passwords, staff details, customer records, or company financial records.
- Do not expose MongoDB, Meilisearch, or the vector database publicly.
- Local Docker use has no hosting bill, but requires a suitable computer and uses its resources.
- No cloud deployment, paid hosting, paid model API, or subscription is configured or authorized here.
- Before production use, add HTTPS, durable backups, authentication hardening, access controls, and a reviewed persistence plan.
- GitHub Pages remains the legacy static preview; it cannot host this full backend application.

## Verified status

The upstream repository and its MIT license were checked. Its current Docker setup requires a multi-service stack; its docs recommend Docker Compose. This branch only pins the upstream source and adds RAO configuration/templates. It has not yet been built, started, or deployed.
