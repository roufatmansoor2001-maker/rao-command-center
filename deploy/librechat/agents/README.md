# RAO JARVIS Agent setup guide

These seven files are the approved starter instructions for the RAO specialist team. They are intentionally kept as prompt templates: creating a text file does not create an active LibreChat Agent.

## Recommended creation order

Create each Agent in LibreChat's Agent Builder. Use the exact name and paste the matching Markdown file's body into the Instructions field. Select a model/provider that is already configured and test each Agent with a harmless sample task.

| Order | Agent name | Responsibility | Prompt file |
|---:|---|---|---|
| 1 | JARVIS | Master coordination and final synthesis | `JARVIS.md` |
| 2 | STRATEGOS | Partnerships, growth, negotiation | `STRATEGOS.md` |
| 3 | DEVIL'S ADVOCATE | Independent risk challenge | `DEVILS-ADVOCATE.md` |
| 4 | TAX CONTROL | Invoices, VAT and deductions | `TAX-CONTROL.md` |
| 5 | MONEY MANAGER | Cash flow and reconciliation | `MONEY-MANAGER.md` |
| 6 | PROFIT HUNTER | Unit economics and margins | `PROFIT-HUNTER.md` |
| 7 | SECURITY | Privacy and technical review | `SECURITY.md` |

## Configure real delegation

1. Create and save all six specialist Agents first.
2. Open JARVIS in Agent Builder.
3. In its Subagents settings, enable subagents and select the six specialist Agents by their saved IDs.
4. Save JARVIS and test one request that requires two specialists.
5. Confirm that the run shows real child-agent activity and that JARVIS synthesizes their outputs. A normal chat response that merely says it delegated is not proof.

The exact saved Agent IDs are created by LibreChat at runtime; they are not guessed or hard-coded in this repository.

## Approval and privacy rules

- Keep all Agents private. Do not enable public sharing.
- Do not attach live company, worker, customer, tax, or bank records until authentication, access control, and storage have been reviewed.
- No Agent may send a message, make a call, pay, transfer, publish, or make a binding commitment without explicit user approval.
- Do not paste provider secrets into Agent instructions or GitHub.
