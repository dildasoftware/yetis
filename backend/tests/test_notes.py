import pytest

from app.db import init_db
from app.errors import NotFoundError, ValidationFailedError
from app.schemas.api import NoteRequest
from app.services.notes import save_note, seed_notes_if_empty


def test_save_note_creates_and_overwrites():
    init_db()
    first = save_note(
        NoteRequest(
            slot_id="MON-2-6A",
            date="2026-12-14",
            text="3 ile bölünebilme ilk not.",
        )
    )
    assert first.author_id == "TCH-MATH-1"

    updated = save_note(
        NoteRequest(
            slot_id="MON-2-6A",
            date="2026-12-14",
            text="Güncellenmiş ders notu.",
        )
    )
    assert updated.text == "Güncellenmiş ders notu."


def test_save_note_rejects_blank_or_unknown_slot():
    init_db()
    with pytest.raises(ValidationFailedError):
        save_note(NoteRequest(slot_id="MON-2-6A", date="2026-12-14", text="     "))

    with pytest.raises(NotFoundError):
        save_note(
            NoteRequest(
                slot_id="UNKNOWN-SLOT",
                date="2026-12-14",
                text="Geçerli uzunlukta not.",
            )
        )


def test_seed_notes_if_empty_does_not_overwrite_existing():
    init_db()
    save_note(
        NoteRequest(
            slot_id="MON-2-6A",
            date="2026-12-14",
            text="Öğretmen özel notu.",
        )
    )
    seed_notes_if_empty()

    from app.services.attendance import _load_note_for_slot

    note = _load_note_for_slot("MON-2-6A", "2026-12-14")
    assert note is not None
    assert note.text == "Öğretmen özel notu."


def test_cleared_seed_note_stays_absent_after_restart(client):
    key = {"slot_id": "MON-2-6A", "date": "2026-12-14"}
    missed = {"class_id": "6A", "date": key["date"]}
    assert client.get("/api/v1/missed", params=missed).json()["slots"][0]["note"]
    for _ in range(2):
        assert client.delete("/api/v1/notes", params=key).status_code == 204
    seed_notes_if_empty()
    assert client.get("/api/v1/missed", params=missed).json()["slots"][0]["note"] is None


def test_notes_endpoint_validation_and_save(client):
    bad = client.post(
        "/api/v1/notes",
        json={"slot_id": "MON-2-6A", "date": "2026-12-14", "text": "kısa"},
    )
    assert bad.status_code == 422
    assert bad.json()["error"]["code"] == "VALIDATION_ERROR"

    ok = client.post(
        "/api/v1/notes",
        json={
            "slot_id": "MON-2-6A",
            "date": "2026-12-14",
            "text": "2 ve 3 ile bölünebilme örnekleri çözüldü.",
        },
    )
    assert ok.status_code == 200
    assert ok.json()["author_id"] == "TCH-MATH-1"
