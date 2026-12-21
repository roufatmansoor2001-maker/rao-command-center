# Windows 11 local installation

## Prerequisites

1. Windows 11 with WSL 2 enabled.
2. Git for Windows (including Git Bash).
3. Docker Desktop for Windows, using the WSL 2 backend.
4. At least 8 GB RAM recommended; more is preferable for local containers. Keep adequate free disk space for Docker images and database volumes.

## Install

Open PowerShell (normal user, not Administrator) and run:

\`\`\`powershell
Set-ExecutionPolicy -Scope Process Bypass
.\INSTALL-WINDOWS.ps1
\`\`\`

The script checks Git, Git Bash and Docker Desktop, waits for the Docker engine, checks out the dedicated \`rebuild/librechat-foundation\` branch with its pinned LibreChat submodule, runs the existing preparation script, validates Compose configuration, and starts the containers. It does not merge the PR, change \`main\`, publish a cloud service, or configure a model provider.

If Docker Desktop is missing, install it from the official Docker website, enable its WSL 2 engine, reboot if requested, then rerun the installer. If Git for Windows is missing, install it with Git Bash enabled.

## First launch

Open \`http://localhost:3080\` on the PC and complete first-user setup. The first account becomes the initial administrator. Immediately review registration settings and restrict account creation. Do not add Rao employee, customer, invoice, or financial data until authentication, backups, and access controls have been checked.

No model provider is preconfigured. Live AI responses require a provider credential configured locally in the LibreChat environment; never put keys in GitHub or send them in chat.

## iPhone access

The intended remote path is a private VPN between this Windows PC and the iPhone (for example, Tailscale installed on both devices under the same private account). Do not expose port 3080 on the public internet and do not configure router port forwarding. The PC must be powered on, Docker Desktop running, and the app healthy for iPhone access to work. A private VPN connection and HTTPS/access hardening must be completed and tested before using it outside the PC.

## Current limitations

This installs the LibreChat foundation only. It does not mean the seven RAO specialist Agents are already created in Agent Builder, that their real delegation is production-tested, or that a model provider is active. Those are separate configuration and acceptance-test steps.
