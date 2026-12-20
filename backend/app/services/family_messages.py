import sqlite3
from contextlib import closing

from app import seed
from app.db import get_conn
from app.errors import AppError, NotFoundError, ValidationFailedError
from app.schemas.family import FamilyMessageItem, FamilyMessageRole
from app.services.progress import student_packages

MAX_MESSAGES_PER_MIN = 10
MIN_MESSAGE_LEN = 2
MAX_MESSAGE_LEN = 500


def _ensure_table(conn: sqlite3.Connection) -> None:
    # Already-open jury preview databases may predate the family_messages table.
    conn.execute("""
        CREATE TABLE IF NOT EXISTS family_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id TEXT NOT NULL,
            package_id TEXT,
            sender_role TEXT NOT NULL,
            body TEXT NOT NULL,
            created INTEGER NOT NULL
        )
    """)


def _student_names() -> dict[str, str]:
    school_class = seed.load_class()
    if school_class is None:
        return {}
    return {s.id: s.display_name for s in school_class.students}


def _to_item(row: sqlite3.Row, names: dict[str, str]) -> FamilyMessageItem:
    sid = str(row["student_id"])
    return FamilyMessageItem(
        id=int(row["id"]),
        student_id=sid,
        student_name=names.get(sid, sid),
        package_id=str(row["package_id"]) if row["package_id"] is not None else None,
        sender_role=str(row["sender_role"]),  # type: ignore[arg-type]
        body=str(row["body"]),
        created=int(row["created"]),
    )


def send_family_message(
    student_id: str,
    sender_role: FamilyMessageRole,
    body: str,
    package_id: str | None = None,
) -> FamilyMessageItem:
    names = _student_names()
    if student_id not in names:
        raise NotFoundError("Öğrenci bulunamadı.", {"student_id": student_id})

    trimmed = body.strip()
    if not MIN_MESSAGE_LEN <= len(trimmed) <= MAX_MESSAGE_LEN:
        raise ValidationFailedError("Mesaj 2 ile 500 karakter arasında olmalıdır.")

    clean_pkg = package_id.strip() if package_id and package_id.strip() else None

    if clean_pkg and not any(card.package_id == clean_pkg for card in student_packages(student_id)):
        raise ValidationFailedError("Paket bu öğrenciye atanmamış.")

    with closing(get_conn()) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        _ensure_table(conn)
        recent = conn.execute(
            "SELECT COUNT(*) FROM family_messages "
            "WHERE student_id=? AND sender_role=? AND created >= unixepoch() - 60",
            (student_id, sender_role),
        ).fetchone()[0]
        if int(recent) >= MAX_MESSAGES_PER_MIN:
            raise AppError(
                "RATE_LIMIT",
                "Çok sık mesaj gönderildi. Bir dakika sonra tekrar deneyin.",
                429,
            )
        cur = conn.execute(
            "INSERT INTO family_messages (student_id, package_id, sender_role, body, created) "
            "VALUES (?, ?, ?, ?, unixepoch())",
            (student_id, clean_pkg, sender_role, trimmed),
        )
        row = conn.execute("SELECT * FROM family_messages WHERE id=?", (cur.lastrowid,)).fetchone()
    return _to_item(row, names)


def list_family_messages(student_id: str | None = None) -> list[FamilyMessageItem]:
    names = _student_names()
    with closing(get_conn()) as conn:
        _ensure_table(conn)
        if student_id is not None:
            rows = conn.execute(
                "SELECT * FROM family_messages WHERE student_id=? ORDER BY created DESC, id DESC",
                (student_id,),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM family_messages ORDER BY created DESC, id DESC"
            ).fetchall()
    return [_to_item(row, names) for row in rows]
