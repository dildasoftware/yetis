from datetime import UTC, date, datetime

from app import seed
from app.config import get_settings
from app.errors import NotFoundError
from app.schemas.progress import GuidanceAlert
from app.schemas.school import SchoolClass
from app.services.attendance import AttendanceSource, absent_streak


def load_class_or_404(class_id: str) -> SchoolClass:
    school_class = seed.load_class()
    if school_class is None or school_class.id != class_id:
        raise NotFoundError("Sınıf bulunamadı.", {"class_id": class_id})
    return school_class


def is_over_threshold(student_id: str, on: date, source: AttendanceSource | None = None) -> bool:
    """Eşiği aşan öğrenciye paket yerine rehberlik uyarısı gider (F11)."""
    streak = absent_streak(student_id, on, source=source)
    return streak >= get_settings().GUIDANCE_THRESHOLD_DAYS


def absent_student_ids(on: date, source: AttendanceSource) -> list[str]:
    """O gün en az bir ders saatinde devamsız olan öğrenciler, programdaki sırayla."""
    seen: list[str] = []
    for slot in seed.load_timetable():
        for sid in source.absent_ids_for_slot(slot.slot_id, on.isoformat()):
            if sid not in seen:
                seen.append(sid)
    return seen


def guidance_alerts(
    class_id: str, on: date, source: AttendanceSource | None = None
) -> list[GuidanceAlert]:
    """Eşiği aşan devamsızlar için uyarı; saklanmaz, her istekte yoklamadan hesaplanır."""
    school_class = load_class_or_404(class_id)
    active_source = source or AttendanceSource()
    class_ids = {student.id for student in school_class.students}
    threshold = get_settings().GUIDANCE_THRESHOLD_DAYS
    created_at = datetime.now(UTC)

    alerts: list[GuidanceAlert] = []
    for sid in absent_student_ids(on, active_source):
        if sid not in class_ids:
            continue
        streak = absent_streak(sid, on, source=active_source)
        if streak >= threshold:
            alerts.append(
                GuidanceAlert(
                    student_id=sid,
                    absent_days=streak,
                    threshold=threshold,
                    created_at=created_at,
                )
            )
    return alerts
