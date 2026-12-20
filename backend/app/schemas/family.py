from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import Subject

FamilyAttendanceState = Literal[
    "not_started", "in_progress", "done", "stuck", "preparing", "guidance"
]
FamilyMessageRole = Literal["parent", "teacher"]


class FamilyAttendanceStats(BaseModel):
    absent_days: int
    missed_lessons: int
    caught_up_lessons: int
    caught_up_days: int
    pending_lessons: int
    completion_percent: int
    caught_up_dates: list[str]


class FamilyAttendanceEntry(BaseModel):
    date: str
    slot_id: str
    period: int
    subject: Subject
    topic: str
    package_id: str | None = None
    state: FamilyAttendanceState
    caught_up_at: str | None = None


class SubjectCurriculumProgress(BaseModel):
    subject: Subject
    current_outcome_id: str | None
    current_theme: str | None
    current_topic: str | None
    current_outcome_text: str | None
    latest_note: str | None = None
    latest_lesson_date: str | None = None
    completed_outcomes: int
    total_outcomes: int
    progress_percent: int
    next_outcome_id: str | None = None
    next_outcome_text: str | None = None


class FamilyOverview(BaseModel):
    student_id: str
    display_name: str
    class_id: str
    grade: int
    stats: FamilyAttendanceStats
    attendance: list[FamilyAttendanceEntry]
    curriculum: list[SubjectCurriculumProgress]


class FamilyMessageRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    body: str = Field(min_length=2, max_length=500)
    package_id: str | None = Field(default=None, max_length=120)


class FamilyMessageItem(BaseModel):
    id: int
    student_id: str
    student_name: str
    package_id: str | None = None
    sender_role: FamilyMessageRole
    body: str
    created: int
