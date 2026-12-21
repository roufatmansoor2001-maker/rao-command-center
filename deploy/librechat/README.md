# RAO JARVIS — LibreChat foundation

This branch uses the official LibreChat source as a pinned Git submodule. It preserves upstream attribution and makes the exact source revision reproducible.

- Upstream: https://github.com/LibreChat-AI/LibreChat
- Pinned upstream commit: `f445c04b73675af84b80c66b4fa9c62a919620a8`
- Upstream license: MIT. Keep the upstream LICENSE and notices.
- This is an integration branch, not a deployed service.

## Prepare locally

Requirements: Git, Docker Desktop/Engine with Docker Compose, and OpenSSL.

```bash
git clone --branch rebuild/librechat-foundation --recurse-submodules https://github.com/roufatmansoor2001-maker/rao-command-center.git
cd rao-command-center
./deploy/librechat/prepare.sh
```

The script initializes the pinned submodule, installs the RAO YAML and Compose override, copies the upstream environment template and RAO brand assets, and generates local-only Meilisearch/admin-panel secrets if blank. The Compose override builds the API image from the exact pinned source commit rather than pulling a moving `latest` image. It does not add provider credentials or start containers.

## Validate and start

```bash
cd vendor/LibreChat
docker compose config --quiet
docker compose up -d --build
```

Open `http://localhost:3080`. Complete the first-user setup, then disable open registration before exposing the service beyond a trusted local machine. Configure an AI provider in LibreChat; no provider key is bundled.

## RAO Agent roles

The seven files in `agents/` are starter system-prompt templates for JARVIS, STRATEGOS, DEVIL'S ADVOCATE, TAX CONTROL, MONEY MANAGER, PROFIT HUNTER, and SECURITY. They must be created in Agent Builder and tested individually before they count as active agents.

## Security and cost boundaries

- Never commit `.env`, provider keys, passwords, staff details, customer records, or company financial records.
- Do not expose MongoDB, Meilisearch, or the vector database directly to the internet.
- Local Docker use has no hosting bill, but consumes the host computer's resources.
- No cloud hosting, paid model API, or subscription is configured or authorized.
- Before production use, configure HTTPS, durable backups, authentication hardening, access controls, and a reviewed persistence plan.
- GitHub Pages remains the legacy static preview and cannot host this full backend application.

## Verified status

The upstream commit and its MIT license were checked against GitHub. GitHub Actions validates shell syntax, RAO YAML, Compose configuration, and builds the API image from the pinned source. The containers have not yet been started or health-tested on a live host, and no active RAO Agent or production deployment is claimed.
