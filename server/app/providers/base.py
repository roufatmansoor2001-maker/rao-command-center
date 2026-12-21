"""Provider adapter contract. Implementations must keep credentials server-side."""
from typing import Protocol

from ..schemas import AgentResult, AgentTask


class ProviderNotConfigured(RuntimeError):
    """Raised when no approved model provider is configured."""


class ProviderAdapter(Protocol):
    provider_name: str

    async def execute(self, task: AgentTask, system_role: str) -> AgentResult:
        """Execute one scoped specialist task and return a structured result."""
        ...
