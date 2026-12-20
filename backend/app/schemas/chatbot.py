from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class ChatMessage(BaseModel):
    model_config = ConfigDict(extra="forbid")

    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=1000)


class ChatRequest(BaseModel):
    """Öğrenci adı, numarası veya devamsızlık alanı bilerek yasaklanır (AGENTS.md 7.2)."""

    model_config = ConfigDict(extra="forbid")

    question: str = Field(min_length=2, max_length=500)
    history: list[ChatMessage] = Field(default_factory=list, max_length=8)


class ChatSource(BaseModel):
    page: str
    excerpt: str


class GeneratedChatAnswer(BaseModel):
    answer: str = Field(min_length=5, max_length=1200)


class ChatResponse(BaseModel):
    answer: str
    sources: list[ChatSource]
    mode: Literal["LIVE", "RAG_LOCAL"]
