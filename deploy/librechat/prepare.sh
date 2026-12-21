#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
UPSTREAM="$ROOT/vendor/LibreChat"

if [ ! -f "$UPSTREAM/docker-compose.yml" ]; then
  echo "LibreChat submodule is missing. Run: git submodule update --init --recursive"
  exit 1
fi

cp "$ROOT/deploy/librechat/librechat.yaml" "$UPSTREAM/librechat.yaml"
cp "$ROOT/deploy/librechat/docker-compose.override.yaml" "$UPSTREAM/docker-compose.override.yaml"

if [ ! -f "$UPSTREAM/.env" ]; then
  cp "$UPSTREAM/.env.example" "$UPSTREAM/.env"
  echo "Created vendor/LibreChat/.env from the upstream example."
fi

echo "RAO configuration prepared."
echo "Review vendor/LibreChat/.env and set strong, unique secrets before starting."
echo "Do not commit .env or provider credentials."
echo "To start locally, run: cd vendor/LibreChat && docker compose up -d"
