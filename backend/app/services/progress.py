import json
import sqlite3
from contextlib import closing
from datetime import UTC, date, datetime

from app import seed
from app.config import get_settings
from app.db import get_conn
from app.errors import ConflictError, NotFoundError, ValidationFailedError
from app.schemas.common import ProgressState
from app.schemas.package import Package, Question
from app.schemas.progress import (
    Progress,
    ProgressRequest,
    ProgressResponse,
    StudentPackageCard,
)
from app.services import packages
from app.services.attendance import AttendanceSource
from app.services.catalog import weekly_topic
from app.services.guidance import is_over_threshold

# İkinci yanlışta adım adım çözüm gösterilir; o soru artık "çözüldü" ve "takıldı" sayılır.
WRONG_FOR_STEPS = 2
# Dilara'nın kararı: tek soruda ipucuna rağmen ikinci yanlış yeter (örnek pano ve demo adım 7).
STUCK_MIN_QUESTIONS = 1
# Doğru cevaplanan soru `attempts` içinde bu ekle işaretlenir; tablo sütunları sözleşmede sabit
# olduğu için çözülmüş soruları ayrı bir sütunda tutamıyoruz.
SOLVED_SUFFIX = ":solved"


def get_approved_package(package_id: str) -> Package:
    """Öğrenci tarafı yalnız onaylı paketi görür; onaysız paket yokmuş gibi 404 döner."""
    try:
        pkg = packages.get(package_id)
    except NotFoundError:
        pkg = None
    if pkg is None or pkg.status != "approved":
        raise NotFoundError("Paket bulunamadı.", {"id": package_id})
    return pkg


def load_progress(student_id: str, package_id: str) -> Progress | None:
    with closing(get_conn()) as conn:
        return _read_progress(conn, student_id, package_id)


def _read_progress(conn: sqlite3.Connection, student_id: str, package_id: str) -> Progress | None:
    row = conn.execute(
        "SELECT * FROM progress WHERE student_id = ? AND package_id = ?",
        (student_id, package_id),
    ).fetchone()
    if row is None:
        return None
    return Progress(
        student_id=str(row["student_id"]),
        package_id=str(row["package_id"]),
        state=str(row["state"]),
        attempts=json.loads(row["attempts"] or "{}"),
        stuck_on=json.loads(row["stuck_on"] or "[]"),
        channel=row["channel"],
        opened_at=row["opened_at"],
        updated_at=row["updated_at"],
    )


def _save_progress(conn: sqlite3.Connection, progress: Progress) -> None:
    conn.execute(
        """
        INSERT OR REPLACE INTO progress (
            student_id, package_id, state, attempts, stuck_on, channel,
            opened_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            progress.student_id,
            progress.package_id,
            progress.state,
            json.dumps(progress.attempts),
            json.dumps(progress.stuck_on),
            progress.channel,
            progress.opened_at.isoformat() if progress.opened_at else None,
            progress.updated_at.isoformat() if progress.updated_at else None,
        ),
    )


def _find_question(pkg: Package, question_id: str) -> Question:
    for question in pkg.questions:
        if question.id == question_id:
            return question
    raise ValidationFailedError("Soru bu pakette yok.", {"question_id": question_id})


def _wrong_count(attempts: dict[str, int], question_id: str) -> int:
    return attempts.get(question_id, 0)


def _is_solved(attempts: dict[str, int], question_id: str) -> bool:
    return (
        attempts.get(question_id + SOLVED_SUFFIX, 0) > 0
        or _wrong_count(attempts, question_id) >= WRONG_FOR_STEPS
    )


def compute_state(pkg: Package, attempts: dict[str, int]) -> tuple[ProgressState, list[str]]:
    """Durum ve takılınan sorular; stuck, done'dan önceliklidir (sözleşme F)."""
    stuck_ids = [q.id for q in pkg.questions if _wrong_count(attempts, q.id) >= WRONG_FOR_STEPS]
    if len(stuck_ids) >= STUCK_MIN_QUESTIONS:
        return "stuck", stuck_ids
    if all(_is_solved(attempts, q.id) for q in pkg.questions):
        return "done", []
    return "in_progress", []


def question_states(pkg: Package, progress: Progress | None) -> dict[str, ProgressState]:
    attempts = progress.attempts if progress else {}
    states: dict[str, ProgressState] = {}
    for question in pkg.questions:
        qid = question.id
        if _wrong_count(attempts, qid) >= WRONG_FOR_STEPS:
            states[qid] = "stuck"
        elif _is_solved(attempts, qid):
            states[qid] = "done"
        elif _wrong_count(attempts, qid):
            states[qid] = "in_progress"
        else:
            states[qid] = "not_started"
    return states


def _apply_answer(
    attempts: dict[str, int], question: Question, choice_index: int
) -> tuple[bool, str | None, list[str] | None]:
    """Cevabı işler; ilk yanlışta ipucu, aynı soruda ikinci ve sonraki yanlışta adımlar."""
    if choice_index == question.answer_index:
        attempts[question.id + SOLVED_SUFFIX] = 1
        return True, None, None
    attempts[question.id] = _wrong_count(attempts, question.id) + 1
    if attempts[question.id] >= WRONG_FOR_STEPS:
        return False, None, question.steps
    return False, question.hint, None


def record_answer(req: ProgressRequest) -> ProgressResponse:
    with closing(get_conn()) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        if req.submission_id is None:
            return _record_answer(conn, req)
        key = (req.student_id, str(req.submission_id))
        body = req.model_dump_json(exclude={"submission_id"})
        previous = conn.execute(
            "SELECT request, response FROM progress_receipts "
            "WHERE student_id=? AND submission_id=?",
            key,
        ).fetchone()
        if previous:
            if previous["request"] != body:
                raise ConflictError("Bu gönderim daha önce farklı bir yanıt için kullanıldı.")
            return ProgressResponse.model_validate_json(previous["response"])
        result = _record_answer(conn, req)
        conn.execute(
            "INSERT INTO progress_receipts VALUES(?,?,?,?)", (*key, body, result.model_dump_json())
        )
        return result


def _record_answer(conn: sqlite3.Connection, req: ProgressRequest) -> ProgressResponse:
    pkg = get_approved_package(req.package_id)
    question = _find_question(pkg, req.question_id)
    if not 0 <= req.choice_index < len(question.choices):
        raise ValidationFailedError("Seçenek geçersiz.", {"choice_index": req.choice_index})

    now = datetime.now(UTC)
    progress = _read_progress(conn, req.student_id, req.package_id) or Progress(
        student_id=req.student_id,
        package_id=req.package_id,
        state="not_started",
        channel=req.channel,
        opened_at=now,
    )
    attempts = dict(progress.attempts)
    correct, hint, steps = _apply_answer(attempts, question, req.choice_index)
    state, stuck_on = compute_state(pkg, attempts)

    _save_progress(
        conn,
        progress.model_copy(
            update={"attempts": attempts, "state": state, "stuck_on": stuck_on, "updated_at": now}
        ),
    )
    return ProgressResponse(correct=correct, hint=hint, steps=steps, state=state)


def _approved_packages() -> list[Package]:
    conn = get_conn()
    try:
        rows = conn.execute("SELECT body FROM packages WHERE status = 'approved'").fetchall()
    finally:
        conn.close()
    return [Package.model_validate_json(str(row["body"])) for row in rows if row["body"]]


def student_packages(
    student_id: str, source: AttendanceSource | None = None
) -> list[StudentPackageCard]:
    """Öğrencinin devamsız olduğu ders saatlerinin onaylı paketleri, en yeni önce.

    Eşiği aşmış olduğu günün paketi listelenmez; o gün paket yerine rehberlik uyarısı gider.
    """
    school_class = seed.load_class()
    if school_class is None or all(s.id != student_id for s in school_class.students):
        raise NotFoundError("Öğrenci bulunamadı.", {"student_id": student_id})

    active_source = source or AttendanceSource()
    cards: list[StudentPackageCard] = []
    for pkg in _approved_packages():
        if student_id not in active_source.absent_ids_for_slot(pkg.slot_id, pkg.date):
            continue
        if pkg.id.startswith("RP-"):
            expected = packages.return_package_id(
                student_id, pkg.slot_id, pkg.date, pkg.match.outcome_id or ""
            )
            if not get_settings().FEATURE_RETURN_PLAN or pkg.id != expected:
                continue
        elif is_over_threshold(student_id, date.fromisoformat(pkg.date), source=active_source):
            continue
        progress = load_progress(student_id, pkg.id)
        states = question_states(pkg, progress)
        journey = {}
        if get_settings().FEATURE_JOURNEY:
            journey["solved_question_ids"] = [
                qid for qid, state in states.items() if state in ("done", "stuck")
            ]
        cards.append(
            StudentPackageCard(
                **journey,
                question_states=states,
                package_id=pkg.id,
                slot_id=pkg.slot_id,
                date=pkg.date,
                subject=pkg.subject,
                outcome_id=pkg.match.outcome_id,
                topic=weekly_topic(pkg.grade, pkg.subject, pkg.date),
                state=progress.state if progress else "not_started",
            )
        )
    cards.sort(key=lambda card: (card.date, card.slot_id), reverse=True)
    return cards
