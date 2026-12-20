from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.common import (
    Channel,
    Day,
    Mode,
    PackageStatus,
    ProgressState,
    Subject,
    Verdict,
)
from app.schemas.package import NOTE_MAX_CHARS, NOTE_MIN_CHARS, LessonNote
from app.schemas.progress import GuidanceAlert, LadderItem
from app.schemas.school import LessonSlot, Student


class HealthResponse(BaseModel):
    status: Literal["ok"]
    mode: Mode
    ai_ready: bool
    features: dict[str, bool]


class ClassResponse(BaseModel):
    id: str
    grade: int
    school_name: str
    students: list[Student]
    timetable: list[LessonSlot]


class AbsentStudent(BaseModel):
    id: str
    display_name: str
    absent_streak: int  # ardışık iş günü
    over_threshold: bool


class PackageRef(BaseModel):
    id: str
    status: PackageStatus
    verdict: Verdict | None = None


class MissedSlot(BaseModel):
    slot_id: str
    day: Day
    period: int
    subject: Subject
    teacher_id: str
    absent_students: list[AbsentStudent]
    note: LessonNote | None = None
    package: PackageRef | None = None


class MissedResponse(BaseModel):
    class_id: str
    date: str
    slots: list[MissedSlot]


class NoteRequest(BaseModel):
    slot_id: str
    date: str
    text: str = Field(min_length=NOTE_MIN_CHARS, max_length=NOTE_MAX_CHARS)


class GenerateRequest(BaseModel):
    slot_id: str
    date: str


class ApproveRequest(BaseModel):
    acknowledged_warnings: bool = False


class RejectRequest(BaseModel):
    reason: str


class DashboardCounts(BaseModel):
    not_started: int = 0
    in_progress: int = 0
    done: int = 0
    stuck: int = 0


class DashboardRow(BaseModel):
    question_states: dict[str, ProgressState] = {}
    student_id: str
    display_name: str
    package_id: str
    slot_id: str
    subject: Subject
    topic: str
    state: ProgressState
    stuck_on: list[str] = []
    stuck_on_text: list[str] = []
    channel: Channel | None = None


class DashboardResponse(BaseModel):
    class_id: str
    date: str
    counts: DashboardCounts
    rows: list[DashboardRow]
    guidance_alerts: list[GuidanceAlert]
    school_catchup: list[LadderItem] | None = None  # yalnız FEATURE_LADDER=1 iken
