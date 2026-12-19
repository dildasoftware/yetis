from datetime import UTC, datetime

from app import seed
from app.db import get_conn
from app.errors import NotFoundError, ValidationFailedError
from app.schemas.api import NoteRequest
from app.schemas.package import NOTE_MAX_CHARS, NOTE_MIN_CHARS, LessonNote


def seed_notes_if_empty() -> None:
    """Veritabanı boşsa `lesson_notes.json` başlangıç notlarını `notes` tablosuna yükler."""
    initial_notes = seed.load_notes()
    if not initial_notes:
        return

    conn = get_conn()
    try:
        # Son not silinse de uygulama yeniden başladığında demo notunu geri yükleme.
        marked = conn.execute("INSERT OR IGNORE INTO seed_history (name) VALUES ('lesson_notes')")
        if marked.rowcount == 0:
            return
        count_row = conn.execute("SELECT COUNT(*) AS cnt FROM notes").fetchone()
        if count_row is not None and int(count_row["cnt"]) > 0:
            conn.commit()
            return
        now = datetime.now(UTC).isoformat()
        for note in initial_notes:
            conn.execute(
                """
                INSERT OR IGNORE INTO notes (slot_id, date, text, author_id, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (note.slot_id, note.date, note.text, note.author_id, now),
            )
        conn.commit()
    finally:
        conn.close()


def delete_note(slot_id: str, on_date: str) -> None:
    conn = get_conn()
    try:
        conn.execute("DELETE FROM notes WHERE slot_id = ? AND date = ?", (slot_id, on_date))
        conn.commit()
    finally:
        conn.close()


def save_note(req: NoteRequest) -> LessonNote:
    """Öğretmen ders notunu doğrular ve `(slot_id, date)` için kaydeder/günceller."""
    cleaned = req.text.strip()
    if not (NOTE_MIN_CHARS <= len(cleaned) <= NOTE_MAX_CHARS):
        raise ValidationFailedError(
            f"Ders notu {NOTE_MIN_CHARS} ile {NOTE_MAX_CHARS} karakter arasında olmalıdır."
        )

    slots = {slot.slot_id: slot for slot in seed.load_timetable()}
    slot = slots.get(req.slot_id)
    if slot is None:
        raise NotFoundError("Ders saati bulunamadı.", {"slot_id": req.slot_id})

    now = datetime.now(UTC).isoformat()
    conn = get_conn()
    try:
        conn.execute(
            """
            INSERT OR REPLACE INTO notes (slot_id, date, text, author_id, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (req.slot_id, req.date, cleaned, slot.teacher_id, now),
        )
        conn.commit()
    finally:
        conn.close()

    return LessonNote(
        slot_id=req.slot_id,
        date=req.date,
        text=cleaned,
        author_id=slot.teacher_id,
    )
