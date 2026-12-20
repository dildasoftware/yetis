from datetime import date

from app import seed
from app.config import get_settings
from app.db import get_conn
from app.errors import NotFoundError
from app.schemas.api import DashboardCounts, DashboardResponse, DashboardRow
from app.schemas.package import Package
from app.services import packages
from app.services.attendance import AttendanceSource, absent_streak
from app.services.catalog import weekly_topic
from app.services.guidance import guidance_alerts, is_over_threshold, load_class_or_404
from app.services.ladder import LadderRow, compute_ladder
from app.services.progress import load_progress, question_states


def _approved_package_for(slot_id: str, on_date: str) -> Package | None:
    try:
        pkg = packages.get(f"PKG-{on_date}-{slot_id}")
    except NotFoundError:
        return None
    return pkg if pkg.status == "approved" else None


def _approved_packages_up_to(on_iso: str) -> list[tuple[Package, date]]:
    conn = get_conn()
    try:
        rows = conn.execute(
            """
            SELECT body, approved_at FROM packages
            WHERE status = 'approved' AND date <= ? AND id NOT GLOB 'RP-*'
            ORDER BY date ASC, slot_id ASC
            """,
            (on_iso,),
        ).fetchall()
    finally:
        conn.close()

    result: list[tuple[Package, date]] = []
    for row in rows:
        if not row["body"]:
            continue
        pkg = Package.model_validate_json(str(row["body"]))
        approved_at = row["approved_at"]
        approved_on = date.fromisoformat(str(approved_at)[:10] if approved_at else pkg.date)
        result.append((pkg, approved_on))
    return result


def _build_ladder_inputs(
    class_ids: set[str],
    on: date,
    source: AttendanceSource,
) -> tuple[list[LadderRow], dict[str, int]]:
    ladder_rows: list[LadderRow] = []
    absent_days: dict[str, int] = {}

    for pkg, approved_on in _approved_packages_up_to(on.isoformat()):
        pkg_date = date.fromisoformat(pkg.date)
        for sid in source.absent_ids_for_slot(pkg.slot_id, pkg.date):
            if sid not in class_ids:
                continue
            progress = load_progress(sid, pkg.id)
            state = progress.state if progress else "not_started"
            ladder_rows.append(
                LadderRow(
                    student_id=sid,
                    package_id=pkg.id,
                    state=state,
                    approved_on=approved_on,
                )
            )
            # Paket tarihindeki eşik aşımı öğrenci paketi hiç göremediği için korunur.
            current_max = max(
                absent_streak(sid, on, source=source),
                absent_streak(sid, pkg_date, source=source),
            )
            absent_days[sid] = max(absent_days.get(sid, 0), current_max)

    return ladder_rows, absent_days


def _row(student_id: str, display_name: str, pkg: Package) -> DashboardRow:
    progress = load_progress(student_id, pkg.id)
    stuck_on = progress.stuck_on if progress else []
    texts = {q.id: q.text for q in pkg.questions}
    return DashboardRow(
        question_states=question_states(pkg, progress),
        student_id=student_id,
        display_name=display_name,
        package_id=pkg.id,
        slot_id=pkg.slot_id,
        subject=pkg.subject,
        topic=weekly_topic(pkg.grade, pkg.subject, pkg.date),
        state=progress.state if progress else "not_started",
        stuck_on=stuck_on,
        stuck_on_text=[texts[qid] for qid in stuck_on if qid in texts],
        channel=progress.channel if progress else None,
    )


def _count(rows: list[DashboardRow]) -> DashboardCounts:
    counts = {"not_started": 0, "in_progress": 0, "done": 0, "stuck": 0}
    for row in rows:
        counts[row.state] += 1
    return DashboardCounts(**counts)


def build_dashboard(
    class_id: str, on: date, source: AttendanceSource | None = None
) -> DashboardResponse:
    """Devamsız öğrenci × onaylı paket satırları; eşiği aşan öğrenci yalnız uyarıda görünür."""
    school_class = load_class_or_404(class_id)
    active_source = source or AttendanceSource()
    names = {student.id: student.display_name for student in school_class.students}
    on_iso = on.isoformat()

    rows: list[DashboardRow] = []
    for slot in seed.load_timetable():
        absent_ids = active_source.absent_ids_for_slot(slot.slot_id, on_iso)
        if not absent_ids:
            continue
        pkg = _approved_package_for(slot.slot_id, on_iso)
        if pkg is None:
            continue
        for sid in absent_ids:
            if sid not in names or is_over_threshold(sid, on, source=active_source):
                continue
            rows.append(_row(sid, names[sid], pkg))

    alerts = guidance_alerts(class_id, on, source=active_source)
    settings = get_settings()
    if not settings.FEATURE_LADDER:
        return DashboardResponse(
            class_id=class_id,
            date=on_iso,
            counts=_count(rows),
            rows=rows,
            guidance_alerts=alerts,
        )

    ladder_rows, absent_days = _build_ladder_inputs(set(names), on, active_source)
    return DashboardResponse(
        class_id=class_id,
        date=on_iso,
        counts=_count(rows),
        rows=rows,
        guidance_alerts=alerts,
        school_catchup=compute_ladder(ladder_rows, absent_days, on, settings),
    )
