from datetime import date

from app import seed
from app.db import get_conn
from app.schemas.common import Subject
from app.schemas.package import Package, Question
from app.services.guidance import load_class_or_404


def get_warmup_questions(class_id: str, subject: Subject, on_date: date) -> list[Question]:
    """Verilen tarihten önceki en son onaylı paketin sorularını öğrenci adı olmadan döndürür."""
    load_class_or_404(class_id)
    slot_ids = {slot.slot_id for slot in seed.load_timetable() if slot.subject == subject}
    if not slot_ids:
        return []

    conn = get_conn()
    try:
        rows = conn.execute(
            """
            SELECT body FROM packages
            WHERE status = 'approved' AND date < ? AND id NOT GLOB 'RP-*'
            ORDER BY date DESC, version DESC
            """,
            (on_date.isoformat(),),
        ).fetchall()
    finally:
        conn.close()

    for row in rows:
        if not row["body"]:
            continue
        pkg = Package.model_validate_json(str(row["body"]))
        if pkg.slot_id in slot_ids and pkg.subject == subject:
            return pkg.questions
    return []
