from contextlib import closing
from datetime import date

from app import seed
from app.config import get_settings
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
from app.schemas.school import LessonSlot, WeeklyPlan
from app.services import packages, progress
from app.services.attendance import AttendanceSource
from app.services.catalog import package_topic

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


def _find_package_for_slot(
    student_id: str,
    slot_id: str,
    on_date: str,
    return_packages: list[Package],
) -> Package | None:
    pkg = packages.approved_for(slot_id, on_date)
    if pkg is not None:
        return pkg
    if not get_settings().FEATURE_RETURN_PLAN:
        return None
    suffix = f"-{student_id}"
    prefix = f"RP-{on_date}-{slot_id}-"
    for candidate in return_packages:
        if candidate.id.startswith(prefix) and candidate.id.endswith(suffix):
            return candidate
    return None


def _build_entry(
    student_id: str,
    on_date: str,
    slot: LessonSlot,
    plans: list[WeeklyPlan],
    return_packages: list[Package],
) -> FamilyAttendanceEntry:
    pkg = _find_package_for_slot(student_id, slot.slot_id, on_date, return_packages)
    prog = progress.load_progress(student_id, pkg.id) if pkg else None
    state: FamilyAttendanceState = prog.state if prog else ("not_started" if pkg else "preparing")
    caught_up_at = (
        prog.updated_at.date().isoformat()
        if prog and prog.state == "done" and prog.updated_at
        else None
    )
    topic = package_topic(pkg) if pkg else _weekly_topic(plans, on_date, slot.subject)
    return FamilyAttendanceEntry(
        date=on_date,
        slot_id=slot.slot_id,
        period=slot.period,
        subject=slot.subject,
        topic=topic,
        package_id=pkg.id if pkg else None,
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


def _load_non_rejected_packages() -> list[Package]:
    with closing(get_conn()) as conn:
        rows = conn.execute("SELECT body FROM packages WHERE status != 'rejected'").fetchall()
    return [Package.model_validate_json(str(row["body"])) for row in rows if row["body"]]


def _latest_notes_by_subject(
    slots_by_id: dict[str, LessonSlot],
) -> dict[Subject, tuple[str, str]]:
    with closing(get_conn()) as conn:
        rows = conn.execute(
            "SELECT slot_id, date, text FROM notes ORDER BY date DESC, slot_id DESC"
        ).fetchall()
    latest: dict[Subject, tuple[str, str]] = {}
    for row in rows:
        slot = slots_by_id.get(str(row["slot_id"]))
        if slot and slot.subject not in latest:
            latest[slot.subject] = (str(row["text"]), str(row["date"]))
    return latest


def _subject_progress(
    subject: Subject,
    outcomes: list[Outcome],
    plans: list[WeeklyPlan],
    all_packages: list[Package],
    latest_notes: dict[Subject, tuple[str, str]],
) -> SubjectCurriculumProgress:
    covered_ids: set[str] = set()
    for plan in plans:
        if plan.subject == subject:
            covered_ids.update(plan.outcome_ids)
    for pkg in all_packages:
        if pkg.subject == subject and pkg.match.outcome_id:
            covered_ids.add(pkg.match.outcome_id)

    idx = 0
    for i, outcome in enumerate(outcomes):
        if outcome.id in covered_ids:
            idx = i

    current = outcomes[idx]
    matching_plan = next(
        (
            plan
            for plan in reversed(plans)
            if plan.subject == subject and current.id in plan.outcome_ids
        ),
        None,
    )
    next_outcome = outcomes[idx + 1] if idx + 1 < len(outcomes) else None
    note_pair = latest_notes.get(subject)
    total = len(outcomes)
    completed = idx + 1
    return SubjectCurriculumProgress(
        subject=subject,
        current_outcome_id=current.id,
        current_theme=current.theme,
        current_topic=matching_plan.topic if matching_plan else current.theme,
        current_outcome_text=current.text,
        latest_note=note_pair[0] if note_pair else None,
        latest_lesson_date=note_pair[1] if note_pair else None,
        completed_outcomes=completed,
        total_outcomes=total,
        progress_percent=round(completed * 100 / total),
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
    all_packages = _load_non_rejected_packages()
    return_packages = [
        pkg for pkg in all_packages if pkg.status == "approved" and pkg.id.startswith("RP-")
    ]

    entries: list[FamilyAttendanceEntry] = []
    for d_iso, slot_id in active_source.missed_lessons(student_id, "0000-01-01", "9999-12-31"):
        slot = slots_by_id.get(slot_id)
        if slot is None:
            continue
        entries.append(_build_entry(student_id, d_iso, slot, plans, return_packages))
    entries.sort(key=lambda e: (e.date, e.period), reverse=True)

    outcomes_by_subject: dict[Subject, list[Outcome]] = {}
    for outcome in seed.load_outcomes():
        outcomes_by_subject.setdefault(outcome.subject, []).append(outcome)
    latest_notes = _latest_notes_by_subject(slots_by_id)
    curriculum = [
        _subject_progress(subject, outcomes_by_subject[subject], plans, all_packages, latest_notes)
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
