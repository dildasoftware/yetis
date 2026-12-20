from dataclasses import dataclass, replace
from datetime import date
from typing import Literal

from pydantic import BaseModel

from app import seed
from app.ai import AIProvider
from app.config import get_settings
from app.errors import NotFoundError, ValidationFailedError
from app.schemas.common import Subject
from app.schemas.curriculum import Outcome
from app.schemas.school import LessonSlot
from app.services import packages
from app.services.attendance import AttendanceSource
from app.services.catalog import package_topic, weekly_plan
from app.services.progress import student_packages


class PlanItem(BaseModel):
    outcome_id: str
    text: str
    subject: Subject
    order: int
    level: Literal[1, 2]
    package_id: str | None
    is_estimated: bool = True


@dataclass(frozen=True)
class MissedOutcome:
    outcome: Outcome
    day: str
    slot: LessonSlot
    topic: str
    is_estimated: bool = True


def _sequence(student_id: str, start: date, end: date) -> list[MissedOutcome]:
    if not get_settings().FEATURE_RETURN_PLAN:
        raise NotFoundError("Dönüş planı kapalı.")
    if start > end:
        raise ValidationFailedError("Başlangıç tarihi bitiş tarihinden sonra olamaz.")
    school = seed.load_class()
    if not school or all(s.id != student_id for s in school.students):
        raise NotFoundError("Öğrenci bulunamadı.")
    catalog = {o.id: o for o in seed.load_outcomes() if o.grade == school.grade}
    missed: dict[str, MissedOutcome] = {}
    slots = {slot.slot_id: slot for slot in seed.load_timetable()}
    for day, slot_id in AttendanceSource().missed_lessons(
        student_id, start.isoformat(), end.isoformat()
    ):
        slot = slots.get(slot_id)
        if not slot:
            continue
        pkg = packages.approved_for(slot_id, day)
        if pkg and not pkg.match.is_estimated:
            outcome = catalog.get(pkg.match.outcome_id or "")
            if outcome and outcome.subject == slot.subject:
                missed[outcome.id] = MissedOutcome(outcome, day, slot, package_topic(pkg), False)
            continue
        plan = weekly_plan(slot.grade, slot.subject, day)
        if plan:
            for oid in plan.outcome_ids:
                if oid in catalog and catalog[oid].subject == slot.subject:
                    missed.setdefault(oid, MissedOutcome(catalog[oid], day, slot, plan.topic))
    ordered: dict[str, MissedOutcome] = {}
    visiting: set[str] = set()

    def add(item: MissedOutcome) -> None:
        oid = item.outcome.id
        if oid in ordered:
            return
        if oid in visiting:
            raise ValidationFailedError("Kazanım önkoşullarında döngü var.")
        visiting.add(oid)
        for key in item.outcome.prerequisite_ids:
            if key in catalog:
                add(
                    missed.get(key)
                    or replace(
                        item, outcome=catalog[key], topic=catalog[key].text, is_estimated=True
                    )
                )
        visiting.remove(oid)
        ordered[oid] = item

    for item in sorted(
        missed.values(), key=lambda m: (m.outcome.subject, m.outcome.order, m.outcome.id)
    ):
        add(item)
    return list(ordered.values())


def _limit() -> int:
    return min(5, max(0, get_settings().RETURN_PLAN_PACKAGES))


def build(student_id: str, start: date, end: date) -> list[PlanItem]:
    ordered = _sequence(student_id, start, end)
    available = {}
    for card in student_packages(student_id):
        if start.isoformat() <= card.date <= end.isoformat():
            available.setdefault(card.outcome_id, card.package_id)
    return [
        PlanItem(
            outcome_id=item.outcome.id,
            text=item.outcome.text,
            subject=item.outcome.subject,
            order=item.outcome.order,
            level=1 if index < _limit() else 2,
            is_estimated=item.is_estimated,
            package_id=available.get(item.outcome.id) if index < _limit() else None,
        )
        for index, item in enumerate(ordered)
    ]


async def prepare(
    student_id: str, start: date, end: date, outcome_id: str, provider: AIProvider
) -> str:
    for item in _sequence(student_id, start, end)[: _limit()]:
        if item.outcome.id == outcome_id:
            for card in student_packages(student_id):
                if (
                    card.outcome_id == outcome_id
                    and start.isoformat() <= card.date <= end.isoformat()
                ):
                    return card.package_id
            package = await packages.prepare_return_package(
                student_id, item.slot, item.day, item.outcome, item.topic, provider
            )
            return package.id
    raise NotFoundError("Bu kazanım için dönüş paketi hazırlanamaz.")
