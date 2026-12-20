from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class ChatRequest(BaseModel):
    """Yalnız tek soru kabul edilir.

    Sohbet geçmişi ve öğrenci kimlik alanları reddedilir; sunucuya sorudan başka alan ulaşmaz
    (AGENTS.md 7.2).
    """

    model_config = ConfigDict(extra="forbid")

    question: str = Field(min_length=2, max_length=500)


class ChatSource(BaseModel):
    page: str
    excerpt: str


class GeneratedChatAnswer(BaseModel):
    answer: str = Field(min_length=5, max_length=1200)


class ChatResponse(BaseModel):
    answer: str
    sources: list[ChatSource]
    mode: Literal["LIVE", "RAG_LOCAL"]
