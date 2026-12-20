from datetime import date

from app import seed
from app.config import get_settings
from app.errors import NotFoundError
from app.schemas.common import Day, Subject
from app.schemas.progress import ParentMessage
from app.schemas.school import LessonSlot
from app.services import packages
from app.services.attendance import AttendanceSource, absent_streak
from app.services.catalog import package_topic
from app.services.parent_templates import MAX_PARENT_MESSAGE_CHARS, render_f26_message

SUBJECT_NAMES: dict[Subject, str] = {"MATH": "matematik", "SCI": "fen bilimleri"}
_WEEKDAY_TO_DAY: dict[int, Day] = {0: "MON", 1: "TUE", 2: "WED", 3: "THU", 4: "FRI"}

# Devamsızlığın nedeni sorulmaz ve veli suçlanmaz; metin yalnız ne kaçırıldığını ve paketin
# nereden alınacağını söyler (uygulama, okul bilgisayarı, basılı kâğıt).
DELIVERY = (
    "Telafi paketi Yetiş uygulamasında hazır. "
    "Okul bilgisayarında çözebilir ya da basılı paketi okuldan alabilirsiniz."
)
TEMPLATE = "Sayın veli, çocuğunuz {subject} dersinde {topic} konusunu kaçırdı. " + DELIVERY
TEMPLATE_NO_TOPIC = "Sayın veli, çocuğunuz {subject} dersini kaçırdı. " + DELIVERY
ELLIPSIS = "…"


def _turkish_lower(text: str) -> str:
    return text.replace("I", "ı").replace("İ", "i").lower()


def _fit_topic(subject: str, topic: str) -> str:
    """Konu adı uzunsa metin sınıra sığana kadar kısaltılır; diğer bilgiler hep kalır."""
    fixed = len(TEMPLATE.format(subject=subject, topic=""))
    room = MAX_PARENT_MESSAGE_CHARS - fixed
    if len(topic) <= room:
        return topic
    return topic[: max(room - len(ELLIPSIS), 0)].rstrip() + ELLIPSIS


def render_parent_text(subject: Subject, topic: str) -> str:
    subject_name = SUBJECT_NAMES[subject]
    if not topic.strip():
        return TEMPLATE_NO_TOPIC.format(subject=subject_name)
    fitted = _fit_topic(subject_name, _turkish_lower(topic.strip()))
    return TEMPLATE.format(subject=subject_name, topic=fitted)


def count_absent_days_in_month(
    student_id: str,
    on_date: date,
    source: AttendanceSource | None = None,
) -> int:
    """Öğrencinin `on_date` ayının başına kadar en az bir ders kaçırdığı farklı gün sayısı."""
    active_source = source or AttendanceSource()
    count = 0
    for iso in active_source.absent_dates_for_student(student_id):
        parsed = date.fromisoformat(iso)
        if parsed.year == on_date.year and parsed.month == on_date.month and parsed <= on_date:
            count += 1
    return count


def _missed_topics_in_month(
    student_id: str,
    on_date: date,
    source: AttendanceSource,
) -> list[tuple[str, Subject]]:
    slots_by_day: dict[Day, list[LessonSlot]] = {}
    for slot in seed.load_timetable():
        slots_by_day.setdefault(slot.day, []).append(slot)

    month_dates = sorted(
        iso
        for iso in source.absent_dates_for_student(student_id)
        if (parsed := date.fromisoformat(iso)).year == on_date.year
        and parsed.month == on_date.month
        and parsed <= on_date
    )

    topics: list[tuple[str, Subject]] = []
    for d_iso in month_dates:
        day_code = _WEEKDAY_TO_DAY.get(date.fromisoformat(d_iso).weekday())
        if day_code is None:
            continue
        for slot in slots_by_day.get(day_code, []):
            if student_id not in source.absent_ids_for_slot(slot.slot_id, d_iso):
                continue
            pkg = packages.approved_for(slot.slot_id, d_iso)
            topic = package_topic(pkg) if pkg and not pkg.match.is_estimated else ""
            if topic:
                topics.append((topic, slot.subject))
    return topics


def parent_message(
    package_id: str,
    student_id: str,
    source: AttendanceSource | None = None,
) -> ParentMessage:
    """Öğretmen inceleme ekranındaki veli SMS önizlemesi; gönderim yapılmaz."""
    pkg = packages.get(package_id)
    if package_id.startswith("RP-") and (
        not get_settings().FEATURE_RETURN_PLAN
        or package_id
        != packages.return_package_id(student_id, pkg.slot_id, pkg.date, pkg.match.outcome_id or "")
    ):
        raise NotFoundError("Bu öğrenciye ait dönüş paketi bulunamadı.")
    school_class = seed.load_class()
    student = (
        next((s for s in school_class.students if s.id == student_id), None)
        if school_class is not None
        else None
    )
    if student is None:
        raise NotFoundError("Öğrenci bulunamadı.", {"student_id": student_id})

    settings = get_settings()
    if not settings.FEATURE_PARENT_ABSENCE_COUNT:
        text = render_parent_text(pkg.subject, "" if pkg.match.is_estimated else package_topic(pkg))
        return ParentMessage(
            student_id=student_id,
            package_id=package_id,
            text=text,
            char_count=len(text),
            absent_days_this_month=None,
        )

    active_source = source or AttendanceSource()
    pkg_date = date.fromisoformat(pkg.date)
    monthly_days = count_absent_days_in_month(student_id, pkg_date, source=active_source)
    topics = _missed_topics_in_month(student_id, pkg_date, active_source)
    if not topics:
        fallback_topic = "" if pkg.match.is_estimated else package_topic(pkg)
        topics = [(fallback_topic, pkg.subject)] if fallback_topic else []

    is_guidance = (
        absent_streak(student_id, pkg_date, source=active_source)
        >= settings.GUIDANCE_THRESHOLD_DAYS
    )
    text = render_f26_message(
        monthly_days,
        topics,
        is_guidance=is_guidance,
    )
    return ParentMessage(
        student_id=student_id,
        package_id=package_id,
        text=text,
        char_count=len(text),
        absent_days_this_month=monthly_days,
    )
