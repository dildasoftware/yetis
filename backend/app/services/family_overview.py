from contextlib import closing
from datetime import date

from app import seed
from app.db import get_conn
from app.errors import NotFoundError
from app.schemas.common import Subject
from app.schemas.curriculum import Outcome
from app.schemas.family import (
    FamilyAttendanceEntry,
    FamilyAttendanceState,
    FamilyAttendanceStats,
    FamilyOverview,
    SubjectCurriculumProgress,
)
from app.schemas.package import Package
from app.schemas.progress import StudentPackageCard
from app.schemas.school import LessonSlot, WeeklyPlan
from app.services import progress
from app.services.attendance import AttendanceSource
from app.services.catalog import package_topic
from app.services.guidance import is_over_threshold

_CURRICULUM_SUBJECTS: tuple[Subject, ...] = ("MATH", "SCI")


def _iso_week_str(iso_date: str) -> str:
    iso = date.fromisoformat(iso_date).isocalendar()
    return f"{iso.year}-W{iso.week:02d}"


def _weekly_topic(plans: list[WeeklyPlan], iso_date: str, subject: Subject) -> str:
    week = _iso_week_str(iso_date)
    for plan in plans:
        if plan.subject == subject and plan.week == week:
            return plan.topic
    return ""


def _build_entry(
    student_id: str,
    on_date: str,
    slot: LessonSlot,
    plans: list[WeeklyPlan],
    card: StudentPackageCard | None,
    source: AttendanceSource,
) -> FamilyAttendanceEntry:
    state: FamilyAttendanceState = "preparing"
    if card:
        state = card.state
    elif is_over_threshold(student_id, date.fromisoformat(on_date), source=source):
        state = "guidance"
    prog = progress.load_progress(student_id, card.package_id) if card and state == "done" else None
    caught_up_at = (
        prog.updated_at.date().isoformat()
        if prog and prog.state == "done" and prog.updated_at
        else None
    )
    topic = card.topic if card else _weekly_topic(plans, on_date, slot.subject)
    return FamilyAttendanceEntry(
        date=on_date,
        slot_id=slot.slot_id,
        period=slot.period,
        subject=slot.subject,
        topic=topic,
        package_id=card.package_id if card else None,
        state=state,
        caught_up_at=caught_up_at,
    )


def _compute_stats(entries: list[FamilyAttendanceEntry]) -> FamilyAttendanceStats:
    by_day: dict[str, list[FamilyAttendanceEntry]] = {}
    for entry in entries:
        by_day.setdefault(entry.date, []).append(entry)

    missed_lessons = len(entries)
    caught_up_lessons = sum(1 for entry in entries if entry.state == "done")
    caught_up_days = sum(
        1 for day_entries in by_day.values() if all(e.state == "done" for e in day_entries)
    )
    caught_up_dates = sorted({e.caught_up_at for e in entries if e.caught_up_at})
    completion_percent = (
        round((caught_up_lessons / missed_lessons) * 100) if missed_lessons else 100
    )
    return FamilyAttendanceStats(
        absent_days=len(by_day),
        missed_lessons=missed_lessons,
        caught_up_lessons=caught_up_lessons,
        caught_up_days=caught_up_days,
        pending_lessons=missed_lessons - caught_up_lessons,
        completion_percent=completion_percent,
        caught_up_dates=caught_up_dates,
    )


def _approved_packages() -> list[Package]:
    with closing(get_conn()) as conn:
        rows = conn.execute("SELECT body FROM packages WHERE status = 'approved'").fetchall()
    return [Package.model_validate_json(str(row["body"])) for row in rows if row["body"]]


def _subject_progress(
    subject: Subject,
    outcomes: list[Outcome],
    records: list[Package],
    assigned: set[str],
    slots: dict[str, LessonSlot],
) -> SubjectCurriculumProgress:
    catalog = {outcome.id: outcome for outcome in sorted(outcomes, key=lambda item: item.order)}
    confirmed = [
        pkg
        for pkg in records
        if pkg.subject == subject
        and pkg.slot_id in slots
        and pkg.id.startswith("PKG-")
        and not pkg.match.is_estimated
        and pkg.match.outcome_id in catalog
    ]
    covered = {pkg.match.outcome_id for pkg in confirmed}
    latest = max(confirmed, key=lambda pkg: (pkg.date, slots[pkg.slot_id].period), default=None)
    current = catalog.get(latest.match.outcome_id) if latest else None
    next_outcome = next((o for o in catalog.values() if o.id not in covered), None)
    return SubjectCurriculumProgress(
        subject=subject,
        current_outcome_id=current.id if current else None,
        current_theme=current.theme if current else None,
        current_topic=package_topic(latest) if latest else None,
        current_outcome_text=current.text if current else None,
        latest_note=latest.summary if latest and latest.id in assigned else None,
        latest_lesson_date=latest.date if latest else None,
        completed_outcomes=len(covered),
        total_outcomes=len(catalog),
        progress_percent=round(len(covered) * 100 / len(catalog)),
        next_outcome_id=next_outcome.id if next_outcome else None,
        next_outcome_text=next_outcome.text if next_outcome else None,
    )


def build_family_overview(
    student_id: str,
    source: AttendanceSource | None = None,
) -> FamilyOverview:
    school_class = seed.load_class()
    student = (
        next((s for s in school_class.students if s.id == student_id), None)
        if school_class is not None
        else None
    )
    if school_class is None or student is None:
        raise NotFoundError("Öğrenci bulunamadı.", {"student_id": student_id})

    timetable = seed.load_timetable()
    slots_by_id = {slot.slot_id: slot for slot in timetable}
    plans = seed.load_weekly_plan()
    active_source = source or AttendanceSource()
    all_packages = _approved_packages()
    cards = progress.student_packages(student_id, source=active_source)
    cards_by_lesson: dict[tuple[str, str], StudentPackageCard] = {}
    for card in cards:
        key = (card.date, card.slot_id)
        if key not in cards_by_lesson or card.package_id.startswith("PKG-"):
            cards_by_lesson[key] = card

    entries: list[FamilyAttendanceEntry] = []
    for d_iso, slot_id in active_source.missed_lessons(student_id, "0000-01-01", "9999-12-31"):
        slot = slots_by_id.get(slot_id)
        if slot is None:
            continue
        card = cards_by_lesson.get((d_iso, slot_id))
        entries.append(_build_entry(student_id, d_iso, slot, plans, card, active_source))
    entries.sort(key=lambda e: (e.date, e.period), reverse=True)

    outcomes_by_subject: dict[Subject, list[Outcome]] = {}
    for outcome in seed.load_outcomes():
        if outcome.grade == school_class.grade:
            outcomes_by_subject.setdefault(outcome.subject, []).append(outcome)
    assigned = {card.package_id for card in cards}
    curriculum = [
        _subject_progress(
            subject, outcomes_by_subject[subject], all_packages, assigned, slots_by_id
        )
        for subject in _CURRICULUM_SUBJECTS
        if outcomes_by_subject.get(subject)
    ]

    return FamilyOverview(
        student_id=student.id,
        display_name=student.display_name,
        class_id=school_class.id,
        grade=school_class.grade,
        stats=_compute_stats(entries),
        attendance=entries,
        curriculum=curriculum,
    )
