from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.common import (
    CheckId,
    CheckStatus,
    PackageStatus,
    QualityMode,
    Subject,
    Verdict,
)

CHOICE_COUNT = 4
QUESTION_COUNT = 3
NOTE_MIN_CHARS = 5
NOTE_MAX_CHARS = 280


class LessonNote(BaseModel):
    slot_id: str
    date: str
    text: str = Field(min_length=NOTE_MIN_CHARS, max_length=NOTE_MAX_CHARS)
    author_id: str


class MatchResult(BaseModel):
    outcome_id: str | None
    confidence: Literal["high", "medium", "low"]
    evidence_quote: str | None = None
    is_estimated: bool = False  # not yoksa haftalık plandan gelir


class Question(BaseModel):
    id: str
    type: Literal["choice"] = "choice"
    text: str
    choices: list[str] = Field(min_length=CHOICE_COUNT, max_length=CHOICE_COUNT)
    answer_index: int = Field(ge=0, le=CHOICE_COUNT - 1)
    hint: str
    steps: list[str]


class Finding(BaseModel):
    message: str
    evidence: str  # paketten aynen alıntı


class CheckResult(BaseModel):
    id: CheckId
    status: CheckStatus
    findings: list[Finding] = []


class QualityReport(BaseModel):
    verdict: Verdict
    mode: QualityMode
    checks: list[CheckResult]
    checked_at: datetime


class PackageDraft(BaseModel):
    """Henüz denetlenmemiş, kimliksiz paket içeriği; kalite kapısının girdisi."""

    slot_id: str
    date: str
    subject: Subject
    grade: int
    match: MatchResult
    reading_level: Literal["simple", "very_simple"] = "simple"
    summary: str
    questions: list[Question] = Field(min_length=QUESTION_COUNT, max_length=QUESTION_COUNT)
    content_link_ids: list[str] = []


class Package(PackageDraft):
    id: str
    status: PackageStatus
    version: int = Field(ge=1)
    quality: QualityReport | None = None
