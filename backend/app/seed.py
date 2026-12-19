import json
from functools import lru_cache
from pathlib import Path
from typing import Any, TypeVar

from pydantic import BaseModel

from app.config import BACKEND_DIR
from app.schemas import (
    Attendance,
    ContentLink,
    LessonNote,
    LessonSlot,
    Outcome,
    SchoolClass,
    Timetable,
    WeeklyPlan,
)

SEED_DIR = BACKEND_DIR / "data" / "seed"

T = TypeVar("T", bound=BaseModel)


def _read(name: str) -> Any | None:
    """Dosya henüz yoksa (veri görevleri gelmeden) None döner; testler kırılmasın."""
    path: Path = SEED_DIR / name
    if not path.exists():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def _read_list(name: str, model: type[T]) -> list[T]:
    raw = _read(name)
    return [model.model_validate(item) for item in raw] if raw else []


@lru_cache
def load_class() -> SchoolClass | None:
    raw = _read("class_6a.json")
    return SchoolClass.model_validate(raw) if raw else None


@lru_cache
def load_timetable() -> list[LessonSlot]:
    raw = _read("timetable.json")
    return Timetable.model_validate(raw).slots if raw else []


@lru_cache
def load_attendance() -> list[Attendance]:
    return _read_list("attendance.json", Attendance)


@lru_cache
def load_weekly_plan() -> list[WeeklyPlan]:
    return _read_list("weekly_plan.json", WeeklyPlan)


@lru_cache
def load_outcomes() -> list[Outcome]:
    return _read_list("outcomes.json", Outcome)


@lru_cache
def load_catalog() -> list[ContentLink]:
    return _read_list("content_catalog.json", ContentLink)


@lru_cache
def load_notes() -> list[LessonNote]:
    return _read_list("lesson_notes.json", LessonNote)
