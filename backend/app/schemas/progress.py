from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel

from app.schemas.common import Channel, ProgressState, Subject


class Progress(BaseModel):
    student_id: str
    package_id: str
    state: ProgressState
    attempts: dict[str, int] = {}  # soru kimliği → yanlış deneme sayısı
    stuck_on: list[str] = []
    channel: Channel | None = None
    opened_at: datetime | None = None
    updated_at: datetime | None = None


class GuidanceAlert(BaseModel):
    student_id: str
    absent_days: int
    threshold: int
    created_at: datetime


class ParentMessage(BaseModel):
    acknowledged_at: int | None = None
    student_id: str
    package_id: str
    text: str
    char_count: int
    absent_days_this_month: int | None = None  # yalnız FEATURE_PARENT_ABSENCE_COUNT açıkken


class LadderItem(BaseModel):
    """F28; kuralla hesaplanır, saklanmaz."""

    student_id: str
    package_id: str
    level: Literal[1, 2, 3]  # 1 paket, 2 okulda, 3 rehberlik
    reason: Literal["not_started_2_days", "stuck", "beyond_return_plan", "threshold"]


class StudentPackageCard(BaseModel):
    question_states: dict[str, ProgressState] = {}
    package_id: str
    slot_id: str
    date: str
    subject: Subject
    outcome_id: str | None
    topic: str
    state: ProgressState
    solved_question_ids: list[str] | None = None


class ProgressRequest(BaseModel):
    submission_id: UUID | None = None
    student_id: str
    package_id: str
    question_id: str
    choice_index: int
    channel: Channel


class ProgressResponse(BaseModel):
    correct: bool
    hint: str | None = None
    steps: list[str] | None = None
    state: ProgressState
