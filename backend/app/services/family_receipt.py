from contextlib import closing

from app.db import get_conn


def acknowledged_at(package_id: str, student_id: str, *, record: bool = False) -> int | None:
    # Older, already-open jury visits can carry a database from before this feature.
    with closing(get_conn()) as conn, conn:
        conn.execute("""CREATE TABLE IF NOT EXISTS family_receipts (
            package_id TEXT NOT NULL, student_id TEXT NOT NULL, created INTEGER NOT NULL,
            PRIMARY KEY(package_id, student_id))""")
        if record:
            conn.execute(
                "INSERT INTO family_receipts VALUES (?, ?, unixepoch()) "
                "ON CONFLICT(package_id, student_id) DO NOTHING",
                (package_id, student_id),
            )
        row = conn.execute(
            "SELECT created FROM family_receipts WHERE package_id=? AND student_id=?",
            (package_id, student_id),
        ).fetchone()
        return row[0] if row else None
