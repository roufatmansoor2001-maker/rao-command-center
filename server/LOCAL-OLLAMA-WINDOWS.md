# RAO AI Lab — Windows + local Ollama

This starts the existing RAO multi-agent backend on your Windows PC and routes all seven agents to one model running locally in Ollama. It does not change the published GitHub Pages site or the ChatGPT model.

## What this gives you

- A separate RAO runtime, independent of the ChatGPT app.
- Local inference through Ollama; no hosted model API key is required.
- The existing JARVIS / STRATEGOS / DEVIL'S ADVOCATE / TAX EATER / MONEY MANAGER / PROFIT HUNTER / SECURITY roster.
- Existing persisted handoffs and run history in the backend.
- A fresh temporary RAO bearer token generated each time the script starts.

Local inference means prompts are sent to the Ollama service on this PC. It does not mean every component is offline: the Command Center is still loaded from its web host unless you run a local copy. Model behavior and safeguards depend on the selected model; this does not remove ChatGPT or provider policies.

## One-time setup

1. Install Python 3.11 or newer.
2. Install Ollama for Windows and open the Ollama app.
3. In PowerShell, download a model that your PC can run. Example:
   `ollama pull qwen2.5:3b`
4. Open PowerShell in this folder: `rao-command-center\server`.
5. Start the runtime:
   `powershell -ExecutionPolicy Bypass -File .\run-local-ollama.ps1`

The first run creates `.venv` and installs the backend dependencies. It may take a few minutes.

## Connect the Command Center

While the PowerShell window is running:

- Backend URL: `http://127.0.0.1:8000`
- Copy the session token printed by the script into the existing “Real agent collaboration” connection panel.
- Run the connection check, then start a small test task.

Keep the PowerShell window open. The token exists only in that server process; restarting the script creates a new token. Do not commit the token, paste it into GitHub, or share it publicly.

## Important limits

- This setup is for a browser and backend running on the same Windows PC. `127.0.0.1` on an iPhone points to the iPhone, not your PC.
- The current backend is a single-instance SQLite foundation, not a hardened public production service.
- A small local model may be slower or less capable than hosted models. Check all financial, legal, tax, and operational conclusions against primary documents and qualified professionals.
- This is a separate model runtime, not a way to disable ChatGPT's built-in safety rules.
- No payment, message, publishing, or other consequential external action is enabled by this setup.
