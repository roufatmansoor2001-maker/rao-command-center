#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
UPSTREAM="$ROOT/vendor/LibreChat"

if ! command -v git >/dev/null 2>&1; then
  echo "Git is required." >&2
  exit 1
fi
if ! command -v docker >/dev/null 2>&1 || ! docker compose version >/dev/null 2>&1; then
  echo "Docker Desktop/Engine with the Docker Compose plugin is required." >&2
  exit 1
fi
if ! command -v openssl >/dev/null 2>&1; then
  echo "OpenSSL is required to generate local-only secrets." >&2
  exit 1
fi

git -C "$ROOT" submodule update --init --recursive
if [ ! -f "$UPSTREAM/docker-compose.yml" ] || [ ! -f "$UPSTREAM/.env.example" ]; then
  echo "The pinned LibreChat submodule is incomplete." >&2
  exit 1
fi

cp "$ROOT/deploy/librechat/librechat.yaml" "$UPSTREAM/librechat.yaml"
cp "$ROOT/deploy/librechat/docker-compose.override.yaml" "$UPSTREAM/docker-compose.override.yaml"
mkdir -p "$UPSTREAM/images"
cp "$ROOT/deploy/librechat/assets/"*.svg "$UPSTREAM/images/"

if [ ! -f "$UPSTREAM/.env" ]; then
  cp "$UPSTREAM/.env.example" "$UPSTREAM/.env"
fi

set_if_blank() {
  local key="$1"
  local value="$2"
  local current=""
  if grep -q "^\${key}=" "$UPSTREAM/.env"; then
    current="$(sed -n "s/^\${key}=//p" "$UPSTREAM/.env" | head -n 1)"
    if [ -z "$current" ]; then
      sed -i "s|^\${key}=.*|\${key}=\${value}|" "$UPSTREAM/.env"
    fi
  else
    printf '%s=%s\n' "$key" "$value" >> "$UPSTREAM/.env"
  fi
}

set_if_blank UID "$(id -u)"
set_if_blank GID "$(id -g)"
set_if_blank MEILI_MASTER_KEY "$(openssl rand -hex 32)"
set_if_blank ADMIN_PANEL_SESSION_SECRET "$(openssl rand -hex 32)"

echo "RAO configuration prepared in vendor/LibreChat."
echo "Local secrets were generated in vendor/LibreChat/.env and must never be committed."
echo "No AI provider key was added. Add one only when you choose a provider."
echo "Validate the Compose configuration with: cd vendor/LibreChat && docker compose config --quiet"
echo "Start locally with: cd vendor/LibreChat && docker compose up -d"
