import json
from datetime import date, timedelta

from app import seed
from app.config import get_settings
from app.db import get_conn
from app.errors import NotFoundError, ValidationFailedError
from app.schemas.api import (
    AbsentStudent,
    ClassResponse,
    MissedResponse,
    MissedSlot,
    PackageRef,
)
from app.schemas.common import Day
from app.schemas.package import LessonNote, QualityReport
from app.schemas.school import Attendance, LessonSlot, Student

_WEEKDAY_TO_DAY: dict[int, Day] = {0: "MON", 1: "TUE", 2: "WED", 3: "THU", 4: "FRI"}


class AttendanceSource:
    """Seed yoklaması ile `attendance_manual` tablosunu birleştiren kaynak."""

    def missed_lessons(self, student_id: str, start: str, end: str) -> list[tuple[str, str]]:
        lessons = {
            (r.date, r.slot_id)
            for r in seed.load_attendance()
            if start <= r.date <= end and student_id in r.absent_student_ids
        }
        conn = get_conn()
        try:
            rows = conn.execute(
                "SELECT date, slot_id FROM attendance_manual "
                "WHERE student_id=? AND date BETWEEN ? AND ?",
                (student_id, start, end),
            )
            lessons.update((row["date"], row["slot_id"]) for row in rows)
        finally:
            conn.close()
        return sorted(lessons)

    def absent_ids_for_slot(self, slot_id: str, on_date: str) -> list[str]:
        seen: list[str] = []
        for record in seed.load_attendance():
            if record.date == on_date and record.slot_id == slot_id:
                for sid in record.absent_student_ids:
                    if sid not in seen:
                        seen.append(sid)

        conn = get_conn()
        try:
            rows = conn.execute(
                "SELECT student_id FROM attendance_manual WHERE date = ? AND slot_id = ?",
                (on_date, slot_id),
            ).fetchall()
            for row in rows:
                sid = str(row["student_id"])
                if sid not in seen:
                    seen.append(sid)
        finally:
            conn.close()
        return seen

    def absent_dates_for_student(self, student_id: str) -> set[str]:
        dates = {
            record.date
            for record in seed.load_attendance()
            if student_id in record.absent_student_ids
        }
        conn = get_conn()
        try:
            rows = conn.execute(
                "SELECT DISTINCT date FROM attendance_manual WHERE student_id = ?",
                (student_id,),
            ).fetchall()
            dates.update(str(row["date"]) for row in rows)
        finally:
            conn.close()
        return dates


def absent_streak(
    student_id: str,
    on: date,
    source: AttendanceSource | None = None,
) -> int:
    """`on` gününden geriye doğru (hafta sonlarını atlayarak) ardışık devamsız iş günü sayısı."""
    active_source = source or AttendanceSource()
    absent_dates = active_source.absent_dates_for_student(student_id)

    streak = 0
    cursor = on
    while True:
        if cursor.weekday() >= 5:
            cursor -= timedelta(days=1)
            continue
        if cursor.isoformat() in absent_dates:
            streak += 1
            cursor -= timedelta(days=1)
            continue
        break
    return streak


def _load_note_for_slot(slot_id: str, on_date: str) -> LessonNote | None:
    conn = get_conn()
    try:
        row = conn.execute(
            "SELECT slot_id, date, text, author_id FROM notes WHERE slot_id = ? AND date = ?",
            (slot_id, on_date),
        ).fetchone()
    finally:
        conn.close()
    if row is None:
        return None
    return LessonNote(
        slot_id=str(row["slot_id"]),
        date=str(row["date"]),
        text=str(row["text"]),
        author_id=str(row["author_id"]),
    )


def _load_package_ref_for_slot(slot_id: str, on_date: str) -> PackageRef | None:
    conn = get_conn()
    try:
        row = conn.execute(
            """
            SELECT id, status, body FROM packages
            WHERE slot_id = ? AND date = ? AND id NOT GLOB 'RP-*'
            ORDER BY version DESC LIMIT 1
            """,
            (slot_id, on_date),
        ).fetchone()
    finally:
        conn.close()
    if row is None:
        return None

    verdict = None
    if row["body"]:
        try:
            body_data = json.loads(str(row["body"]))
            quality = body_data.get("quality") if isinstance(body_data, dict) else None
            if isinstance(quality, dict):
                verdict = QualityReport.model_validate(quality).verdict
        except ValueError:
            verdict = None

    return PackageRef(id=str(row["id"]), status=str(row["status"]), verdict=verdict)


def get_class(class_id: str) -> ClassResponse:
    """Sınıf bilgilerini, öğrenci listesini ve ders programını döndürür."""
    school_class = seed.load_class()
    if school_class is None or school_class.id != class_id:
        raise NotFoundError("Sınıf bulunamadı.", {"class_id": class_id})
    return ClassResponse(
        id=school_class.id,
        grade=school_class.grade,
        school_name=school_class.school_name,
        students=school_class.students,
        timetable=seed.load_timetable(),
    )


def get_missed(
    class_id: str,
    on: date,
    source: AttendanceSource | None = None,
) -> MissedResponse:
    """Belirtilen tarihte en az bir devamsızı olan ders saatlerini döndürür."""
    school_class = seed.load_class()
    if school_class is None or school_class.id != class_id:
        raise NotFoundError("Sınıf bulunamadı.", {"class_id": class_id})

    active_source = source or AttendanceSource()
    students_by_id = {student.id: student for student in school_class.students}
    threshold = get_settings().GUIDANCE_THRESHOLD_DAYS
    on_iso = on.isoformat()

    missed_slots: list[MissedSlot] = []
    for slot in seed.load_timetable():
        absent_ids = active_source.absent_ids_for_slot(slot.slot_id, on_iso)
        if not absent_ids:
            continue

        absent_students: list[AbsentStudent] = []
        for sid in absent_ids:
            student = students_by_id.get(sid)
            if student is None:
                continue
            streak = absent_streak(sid, on, source=active_source)
            absent_students.append(
                AbsentStudent(
                    id=student.id,
                    display_name=student.display_name,
                    absent_streak=streak,
                    over_threshold=streak >= threshold,
                )
            )

        if not absent_students:
            continue

        missed_slots.append(
            MissedSlot(
                slot_id=slot.slot_id,
                day=slot.day,
                period=slot.period,
                subject=slot.subject,
                teacher_id=slot.teacher_id,
                absent_students=absent_students,
                note=_load_note_for_slot(slot.slot_id, on_iso),
                package=_load_package_ref_for_slot(slot.slot_id, on_iso),
            )
        )

    return MissedResponse(class_id=class_id, date=on_iso, slots=missed_slots)


def _require_slot(slot_id: str) -> LessonSlot:
    for slot in seed.load_timetable():
        if slot.slot_id == slot_id:
            return slot
    raise NotFoundError("Ders saati bulunamadı.", {"slot_id": slot_id})


def _require_student(student_id: str) -> Student:
    school_class = seed.load_class()
    if school_class is not None:
        for student in school_class.students:
            if student.id == student_id:
                return student
    raise NotFoundError("Öğrenci bulunamadı.", {"student_id": student_id})


def slot_on_date(slot_id: str, on_date: str) -> LessonSlot:
    slot = _require_slot(slot_id)
    try:
        parsed_date = date.fromisoformat(on_date)
    except ValueError as exc:
        raise ValidationFailedError("Tarih geçersiz.", {"date": on_date}) from exc
    if _WEEKDAY_TO_DAY.get(parsed_date.weekday()) != slot.day:
        raise ValidationFailedError(
            "Seçilen tarih bu ders saatinin günüyle uyuşmuyor.",
            {"date": on_date, "slot_id": slot_id, "expected_day": slot.day},
        )

    return slot


def record_absence(on_date: str, slot_id: str, absent_student_ids: list[str]) -> Attendance:
    """Öğretmenin girdiği manuel ders saati yoklamasını kaydeder."""
    slot_on_date(slot_id, on_date)
    unique_ids = list(dict.fromkeys(absent_student_ids))
    for sid in unique_ids:
        _require_student(sid)

    conn = get_conn()
    try:
        for sid in unique_ids:
            conn.execute(
                """
                INSERT OR IGNORE INTO attendance_manual (date, slot_id, student_id, source)
                VALUES (?, ?, ?, 'manual')
                """,
                (on_date, slot_id, sid),
            )
        conn.commit()
    finally:
        conn.close()

    return Attendance(
        date=on_date,
        slot_id=slot_id,
        absent_student_ids=unique_ids,
        source="manual",
    )


def expand_range(
    student_id: str,
    from_date: date,
    to_date: date,
    timetable: list[LessonSlot] | None = None,
) -> list[Attendance]:
    """Tarih aralığını Pzt–Cum ve sınıf programındaki ders saatlerine açar."""
    _require_student(student_id)
    if from_date > to_date:
        raise ValidationFailedError("Başlangıç tarihi bitiş tarihinden sonra olamaz.")

    active_timetable = timetable if timetable is not None else seed.load_timetable()
    slots_by_day: dict[Day, list[LessonSlot]] = {}
    for slot in active_timetable:
        slots_by_day.setdefault(slot.day, []).append(slot)

    seed_keys = {
        (record.date, record.slot_id)
        for record in seed.load_attendance()
        if student_id in record.absent_student_ids
    }

    created: list[Attendance] = []
    conn = get_conn()
    try:
        cursor = from_date
        while cursor <= to_date:
            day_code = _WEEKDAY_TO_DAY.get(cursor.weekday())
            if day_code is not None:
                date_iso = cursor.isoformat()
                for slot in slots_by_day.get(day_code, []):
                    if (date_iso, slot.slot_id) in seed_keys:
                        continue
                    cur = conn.execute(
                        """
                        INSERT OR IGNORE INTO attendance_manual (date, slot_id, student_id, source)
                        VALUES (?, ?, ?, 'manual')
                        """,
                        (date_iso, slot.slot_id, student_id),
                    )
                    if cur.rowcount > 0:
                        created.append(
                            Attendance(
                                date=date_iso,
                                slot_id=slot.slot_id,
                                absent_student_ids=[student_id],
                                source="manual",
                            )
                        )
            cursor += timedelta(days=1)
        conn.commit()
    finally:
        conn.close()

    return created
