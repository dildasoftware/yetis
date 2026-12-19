from datetime import date

import pytest

from app.db import get_conn, init_db
from app.errors import NotFoundError
from app.services.attendance import absent_streak, get_class, get_missed


def test_absent_streak_skips_weekend():
    init_db()
    # Elif (S6A-04) 2026-12-08..11 ve 2026-12-14'te devamsız; 12-13 Aralık hafta sonu atlanır.
    assert absent_streak("S6A-04", date(2026, 12, 14)) == 5
    assert absent_streak("S6A-01", date(2026, 12, 14)) == 1
    assert absent_streak("S6A-04", date(2026, 12, 7)) == 0


def test_get_missed_for_demo_date_and_empty_day():
    init_db()
    missed = get_missed("6A", date(2026, 12, 14))
    assert missed.class_id == "6A"
    assert len(missed.slots) == 1
    slot = missed.slots[0]
    assert slot.slot_id == "MON-2-6A"
    assert [s.id for s in slot.absent_students] == ["S6A-01", "S6A-02", "S6A-03", "S6A-04"]

    elif_item = slot.absent_students[3]
    assert elif_item.absent_streak == 5
    assert elif_item.over_threshold is True
    assert slot.absent_students[0].over_threshold is False

    empty_day = get_missed("6A", date(2026, 12, 7))
    assert empty_day.slots == []


def test_get_missed_merges_manual_attendance():
    init_db()
    conn = get_conn()
    try:
        conn.execute(
            "INSERT INTO attendance_manual (date, slot_id, student_id, source) VALUES (?, ?, ?, ?)",
            ("2026-12-14", "MON-4-6A", "S6A-05", "manual"),
        )
        conn.commit()
    finally:
        conn.close()

    missed = get_missed("6A", date(2026, 12, 14))
    slot_ids = [s.slot_id for s in missed.slots]
    assert slot_ids == ["MON-2-6A", "MON-4-6A"]
    assert missed.slots[1].absent_students[0].id == "S6A-05"


def test_get_class_and_unknown_class():
    cls = get_class("6A")
    assert cls.grade == 6
    assert len(cls.students) == 30
    assert len(cls.timetable) > 0

    with pytest.raises(NotFoundError):
        get_class("9Z")


def test_missed_and_class_endpoints(client):
    cls_res = client.get("/api/v1/classes/6A")
    assert cls_res.status_code == 200
    assert len(cls_res.json()["students"]) == 30

    res = client.get("/api/v1/missed", params={"class_id": "6A", "date": "2026-12-14"})
    assert res.status_code == 200
    data = res.json()
    assert data["class_id"] == "6A"
    assert len(data["slots"]) == 1
    slot = data["slots"][0]
    assert len(slot["absent_students"]) == 4
    # Devamsızlık nedeni hiçbir alanda tutulmaz
    for student in slot["absent_students"]:
        assert set(student.keys()) == {"id", "display_name", "absent_streak", "over_threshold"}
    # Açılışta seed notu yüklenmiş olmalı
    assert slot["note"]["slot_id"] == "MON-2-6A"
    assert slot["package"] is None
