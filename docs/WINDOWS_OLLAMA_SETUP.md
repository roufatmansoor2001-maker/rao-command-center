# RAO JARVIS — Windows + iPhone local Ollama setup

This is the zero-provider-fee route. It keeps model inference on the Windows PC; it does not send Rao prompts to a hosted model vendor. Electricity and internet access are still required.

## Important architecture

- GitHub Pages remains the user interface.
- The Windows 11 PC runs the RAO backend and Ollama.
- The iPhone reaches the PC only over a private Tailscale network. The browser UI remains on GitHub Pages; Tailscale Serve must expose only the local RAO backend to the private tailnet.
- Ollama listens on the PC loopback interface; it is never exposed directly to the public internet.
- Do not point the Render service at `localhost:11434`: on Render, localhost means the Render container, not the Windows PC.
- Do not use a public tunnel or open router/firewall ports for Ollama.

## Before installing

Check the Windows PC's RAM and free disk space. Choose a model that fits the hardware; larger models need substantially more RAM and storage. Do not download a model until its size and the PC's capacity are known.

## Windows 11 steps

1. Install Ollama from its official website: https://ollama.com/download/windows
2. Open PowerShell and verify:
   ```powershell
   ollama --version
   ```
3. Install Tailscale on Windows from https://tailscale.com/download and sign in to the same private tailnet that will be used on the iPhone.
4. Install the Tailscale iOS app from the App Store, sign in to that same tailnet, and enable its VPN connection when using JARVIS.
5. Do not enable public sharing, Funnel, or public port forwarding.

## Local Ollama endpoint

Ollama's OpenAI-compatible endpoint is normally:
```
http://127.0.0.1:11434/v1/chat/completions
```
The RAO backend must call this endpoint from the same Windows PC. The Ollama API must remain bound to loopback; do not change it to listen on all network interfaces.

## Secure iPhone-to-PC route

Use Tailscale Serve to publish the *RAO backend only* to the private tailnet over HTTPS. Keep Ollama private on loopback. The exact Serve command and backend CORS/session settings must be validated against the installed Tailscale version before use. Do not substitute Tailscale Funnel or a public reverse proxy.

## Required configuration (local Windows backend only)

The supplied `server/run-local-ollama.ps1` script configures these values in its own PowerShell process:
- `RAO_ENV=production`
- `RAO_API_TOKEN`: generated randomly and kept server-side; never printed.
- `RAO_DASHBOARD_PASSWORD`: requested securely at startup (minimum 12 characters).
- `RAO_ALLOWED_ORIGINS=https://roufatmansoor2001-maker.github.io`
- `RAO_AGENT_PROVIDER_<AGENT>=ollama` for JARVIS and the six Council specialists.
- `RAO_PROVIDER_OLLAMA_BASE_URL=http://127.0.0.1:11434/v1/chat/completions`
- `RAO_PROVIDER_OLLAMA_MODEL=<the exact model name installed locally>`

Do not replace these with `OPENAI_COMPATIBLE_*` variables; the script and provider router use the namespaced Ollama configuration above.

Never put secrets in GitHub, the frontend, screenshots, or chat. Do not paste credentials into ChatGPT. Enter them directly on the Windows PC.

## Verification checklist

Do not call the setup complete until all checks pass:

1. Ollama responds locally and the selected model is present.
2. The RAO backend health endpoint reports JARVIS as configured.
3. The backend can complete a real Greek-language test prompt through local Ollama.
4. The iPhone, with Tailscale connected, can reach the backend over private HTTPS.
5. The GitHub Pages origin passes CORS and dashboard login works.
6. A voice-input test and a spoken-response test both work in the iPhone browser.
7. A request from outside the private tailnet cannot reach the local backend.
8. No hosted provider, paid fallback, Fish Audio, or other metered service is enabled.

## Current status

This guide is preparation only. No software has been installed on the user's Windows PC, no Tailscale network has been configured, no Ollama model has been downloaded, and no provider has been activated. The Render deployment remains separate and must not be pointed at the Windows loopback address.
