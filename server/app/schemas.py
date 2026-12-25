"""Typed API contracts shared by the UI and provider adapters."""
import json
from datetime import datetime, timezone
from enum import Enum
from typing import Any
from uuid import uuid4

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class AgentId(str, Enum):
    JARVIS = "JARVIS"
    STRATEGOS = "STRATEGOS"
    DEVILS_ADVOCATE = "DEVILS_ADVOCATE"
    TAX_EATER = "TAX_EATER"
    MONEY_MANAGER = "MONEY_MANAGER"
    PROFIT_HUNTER = "PROFIT_HUNTER"
    SECURITY = "SECURITY"


class AgentStatus(str, Enum):
    IDLE = "idle"
    QUEUED = "queued"
    RUNNING = "running"
    REVIEWING = "reviewing"
    SPEAKING = "speaking"
    COMPLETED = "completed"
    BLOCKED = "blocked"
    ERROR = "error"


class AgentDefinition(BaseModel):
    model_config = ConfigDict(frozen=True)
    id: AgentId
    name: str
    role: str


class AgentTask(BaseModel):
    task_id: str = Field(default_factory=lambda: str(uuid4()))
    run_id: str
    agent_id: AgentId
    objective: str = Field(min_length=1, max_length=6000)
    context: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class AgentMessage(BaseModel):
    message_id: str = Field(default_factory=lambda: str(uuid4()))
    run_id: str
    from_agent: AgentId
    to_agent: AgentId
    message_type: str = Field(default="handoff", min_length=1, max_length=40)
    content: str = Field(min_length=1, max_length=12000)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class AgentResult(BaseModel):
    run_id: str
    task_id: str
    agent_id: AgentId
    summary: str
    findings: list[str] = Field(default_factory=list)
    evidence: list[str] = Field(default_factory=list)
    risks: list[str] = Field(default_factory=list)
    confidence: float = Field(ge=0, le=1)
    questions: list[str] = Field(default_factory=list)


class AgentEvent(BaseModel):
    event_id: str = Field(default_factory=lambda: str(uuid4()))
    run_id: str
    agent_id: AgentId
    status: AgentStatus
    detail: str = ""
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class RunRequest(BaseModel):
    objective: str = Field(min_length=1, max_length=6000)
    # Seven allows six specialists plus an optional explicit JARVIS selection.
    agents: list[AgentId] = Field(default_factory=list, max_length=7)
    context: dict[str, Any] = Field(default_factory=dict)

    @model_validator(mode="after")
    def require_explicit_rao_council_handoff(self):
        phrase = "Πάρ’ το στο Rao Command Center και ετοίμασέ το"
        if not self.objective.strip().startswith(phrase):
            raise ValueError("RAO Council requires the explicit handoff phrase: " + phrase)
        if len(self.objective.strip()) <= len(phrase):
            raise ValueError("Add the task details after the explicit RAO Council handoff phrase.")
        return self

    @field_validator("context")
    @classmethod
    def limit_context_size(cls, value: dict[str, Any]) -> dict[str, Any]:
        """Bound caller-supplied context before it is handed to model providers."""
        encoded = json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        if len(encoded) > 48_000:
            raise ValueError("Request context must not exceed 48 KB.")
        return value


class RunResponse(BaseModel):
    run_id: str
    status: str
    assigned_agents: list[AgentId]
    events: list[AgentEvent] = Field(default_factory=list)
    results: list[AgentResult] = Field(default_factory=list)
    synthesis: str | None = None
    messages: list[AgentMessage] = Field(default_factory=list)



class ChatMessage(BaseModel):
    role: str = Field(pattern="^(user|assistant)$")
    content: str = Field(min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    messages: list[ChatMessage] = Field(default_factory=list, max_length=24)


class DashboardLogin(BaseModel):
    password: str = Field(min_length=1, max_length=256)


class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=4000)
    reference_id: str | None = Field(default=None, pattern=r"^[A-Za-z0-9_-]{8,128}$")
