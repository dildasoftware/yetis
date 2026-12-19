from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.common import Day, Subject


class Student(BaseModel):
    id: str  # "S6A-01"
    display_name: str  # ad + soyadın baş harfi, ör. "Ahmet Y."
    class_id: str


class LessonSlot(BaseModel):
    slot_id: str  # "MON-2-6A"
    day: Day
    period: int = Field(ge=1, le=8)
    subject: Subject
    grade: int
    teacher_id: str


class Attendance(BaseModel):
    date: str  # ISO tarih; ders saati bazlı yoklama
    slot_id: str
    absent_student_ids: list[str]
    source: Literal["seed", "manual"]


class AbsenceRange(BaseModel):
    """F27. Devamsızlığın nedeni bilerek tutulmaz."""

    student_id: str
    from_date: str
    to_date: str
    created_by: str


class WeeklyPlan(BaseModel):
    grade: int
    subject: Subject
    week: str  # "2026-W51"
    topic: str
    outcome_ids: list[str]


class SchoolClass(BaseModel):
    """`class_6a.json` biçimi."""

    id: str
    grade: int
    school_name: str
    students: list[Student]


class Timetable(BaseModel):
    """`timetable.json` biçimi."""

    class_id: str
    slots: list[LessonSlot]
