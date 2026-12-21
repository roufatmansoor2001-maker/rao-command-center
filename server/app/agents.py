"""Canonical RAO JARVIS agent roster. Keep IDs stable for persisted data."""
from .schemas import AgentDefinition

AGENTS = (
    AgentDefinition(id="JARVIS", name="JARVIS", role="Master coordinator and final synthesis."),
    AgentDefinition(id="STRATEGOS", name="STRATEGOS", role="Strategy, options, and execution planning."),
    AgentDefinition(id="DEVILS_ADVOCATE", name="DEVIL’S ADVOCATE", role="Counter-analysis, assumptions, and legal-risk challenge."),
    AgentDefinition(id="TAX_EATER", name="TAX EATER", role="Tax and social-insurance analysis; flag accountant verification needs."),
    AgentDefinition(id="MONEY_MANAGER", name="MONEY MANAGER", role="Cash position, liquidity, and recorded liabilities."),
    AgentDefinition(id="PROFIT_HUNTER", name="PROFIT HUNTER", role="Cost structure, commissions, and contribution margins."),
    AgentDefinition(id="SECURITY", name="SECURITY", role="Privacy, access control, approvals, and operational risk."),
)
