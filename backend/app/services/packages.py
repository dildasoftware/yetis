from datetime import UTC, datetime

from app import seed
from app.ai import AIProvider
from app.config import get_settings
from app.db import get_conn
from app.errors import ConflictError, NotFoundError, ValidationFailedError
from app.schemas.curriculum import Outcome
from app.schemas.package import MatchResult, Package, PackageDraft, Question
from app.schemas.school import LessonSlot
from app.services.attendance import slot_on_date
from app.services.catalog import weekly_plan
from app.services.generator import generate_package
from app.services.matching import match_from_weekly_plan, match_outcome
from app.services.quality.gate import run_gate

MAX_CONTENT_LINKS = 2


def _find_slot(slot_id: str) -> LessonSlot:
    for slot in seed.load_timetable():
        if slot.slot_id == slot_id:
            return slot
    raise NotFoundError("Ders saati bulunamadı.", {"slot_id": slot_id})


def _load_note_text(slot_id: str, on_date: str) -> str | None:
    conn = get_conn()
    try:
        row = conn.execute(
            "SELECT text FROM notes WHERE slot_id = ? AND date = ?",
            (slot_id, on_date),
        ).fetchone()
        return str(row["text"]) if row is not None else None
    finally:
        conn.close()


def _select_content_link_ids(outcome_id: str) -> list[str]:
    return [link.id for link in seed.load_catalog() if outcome_id in link.outcome_ids][
        :MAX_CONTENT_LINKS
    ]


def _load_package(package_id: str) -> Package | None:
    conn = get_conn()
    try:
        row = conn.execute("SELECT body FROM packages WHERE id = ?", (package_id,)).fetchone()
        if row is None or not row["body"]:
            return None
        return Package.model_validate_json(str(row["body"]))
    finally:
        conn.close()


def approved_for(slot_id: str, on_date: str) -> Package | None:
    pkg = _load_package(f"PKG-{on_date}-{slot_id}")
    return pkg if pkg and pkg.status == "approved" else None


def _save_package(
    pkg: Package,
    *,
    approved_at: str | None = None,
    acknowledged_warnings: bool = False,
    reject_reason: str | None = None,
    create_only: bool = False,
) -> None:
    conn = get_conn()
    try:
        conn.execute(
            f"""
            INSERT OR {"IGNORE" if create_only else "REPLACE"} INTO packages (
                id, slot_id, date, status, version, body,
                approved_at, acknowledged_warnings, reject_reason
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                pkg.id,
                pkg.slot_id,
                pkg.date,
                pkg.status,
                pkg.version,
                pkg.model_dump_json(),
                approved_at,
                int(acknowledged_warnings),
                reject_reason,
            ),
        )
        conn.commit()
    finally:
        conn.close()


async def generate_for_slot(
    slot_id: str,
    on_date: str,
    *,
    regenerate: bool = False,
    provider: AIProvider | None = None,
) -> Package:
    """Ders saati için paket üretir ve denetler; kayıt varsa ve regenerate değilse onu döner."""
    slot = slot_on_date(slot_id, on_date)
    package_id = f"PKG-{on_date}-{slot_id}"
    existing = _load_package(package_id)
    if existing is not None and not regenerate:
        return existing

    outcomes = seed.load_outcomes()
    note_text = _load_note_text(slot_id, on_date)
    if note_text and note_text.strip():
        match = await match_outcome(
            note_text, slot.grade, slot.subject, outcomes, provider=provider
        )
    else:
        plan = weekly_plan(slot.grade, slot.subject, on_date)
        if plan is None or not plan.outcome_ids:
            raise ValidationFailedError("Bu hafta için planlanmış kazanım yok. Ders notu girin.")
        match = match_from_weekly_plan(plan)
        note_text = plan.topic

    if match.outcome_id is None:
        raise ValidationFailedError("Not hiçbir kazanıma uymadı; notu açıklaştırın.")

    outcome = next((item for item in outcomes if item.id == match.outcome_id), None)
    if outcome is None:
        raise ValidationFailedError("Not hiçbir kazanıma uymadı; notu açıklaştırın.")

    version = existing.version + 1 if existing else 1
    pkg = await build_review_package(
        package_id, slot, on_date, outcome, match, note_text or outcome.text, version, provider
    )
    _save_package(pkg)
    return pkg


async def build_review_package(
    package_id: str,
    slot: LessonSlot,
    on_date: str,
    outcome: Outcome,
    match: MatchResult,
    topic: str,
    version: int,
    provider: AIProvider | None,
) -> Package:
    draft = await generate_package(outcome, topic, slot.grade, slot.subject, provider=provider)
    draft = draft.model_copy(
        update={
            "slot_id": slot.slot_id,
            "date": on_date,
            "match": match,
            "content_link_ids": _select_content_link_ids(outcome.id),
        }
    )

    quality = await run_gate(draft, outcome, slot.subject, provider=provider)
    return Package(
        id=package_id,
        status="review",
        version=version,
        quality=quality,
        **draft.model_dump(),
    )


def get(package_id: str) -> Package:
    pkg = _load_package(package_id)
    if pkg is None:
        raise NotFoundError("Paket bulunamadı.", {"id": package_id})
    return pkg


def return_package_id(student_id: str, slot_id: str, day: str, outcome_id: str) -> str:
    return f"RP-{day}-{slot_id}-{outcome_id}-{student_id}"


async def prepare_return_package(
    student_id: str,
    slot: LessonSlot,
    day: str,
    outcome: Outcome,
    topic: str,
    provider: AIProvider,
) -> Package:
    package_id = return_package_id(student_id, slot.slot_id, day, outcome.id)
    existing = _load_package(package_id)
    if existing:
        return existing
    match = MatchResult(outcome_id=outcome.id, confidence="low", is_estimated=True)
    package = await build_review_package(
        package_id,
        slot.model_copy(update={"subject": outcome.subject}),
        day,
        outcome,
        match,
        topic,
        1,
        provider,
    )
    # A simultaneous preparation must never overwrite a teacher edit or approval.
    _save_package(package, create_only=True)
    return get(package_id)


async def regenerate_return_package(
    package_id: str, slot_id: str, day: str, provider: AIProvider
) -> Package:
    if not get_settings().FEATURE_RETURN_PLAN or not package_id.startswith("RP-"):
        raise NotFoundError("Dönüş paketi bulunamadı.")
    existing = get(package_id)
    if (existing.slot_id, existing.date) != (slot_id, day) or existing.status == "approved":
        raise ConflictError("Bu paket yeniden üretilemez.")
    outcome = next((o for o in seed.load_outcomes() if o.id == existing.match.outcome_id), None)
    if not outcome:
        raise NotFoundError("Kazanım bulunamadı.")
    slot = _find_slot(slot_id).model_copy(update={"subject": outcome.subject})
    plan = weekly_plan(slot.grade, slot.subject, day)
    topic = plan.topic if plan and outcome.id in plan.outcome_ids else outcome.text
    updated = await build_review_package(
        package_id, slot, day, outcome, existing.match, topic, existing.version + 1, provider
    )
    _save_package(updated)
    return updated


async def update(
    package_id: str,
    summary: str,
    questions: list[Question],
    *,
    provider: AIProvider | None = None,
) -> Package:
    """Paketin yalnız özet ve sorularını günceller; kalite kapısını yeniden çalıştırır."""
    pkg = get(package_id)
    if pkg.status == "approved":
        raise ConflictError("Onaylanmış paket düzenlenemez.", {"id": package_id})

    draft = PackageDraft(
        slot_id=pkg.slot_id,
        date=pkg.date,
        subject=pkg.subject,
        grade=pkg.grade,
        match=pkg.match,
        reading_level=pkg.reading_level,
        summary=summary.strip(),
        questions=questions,
        content_link_ids=pkg.content_link_ids,
    )
    outcome = next(
        (item for item in seed.load_outcomes() if item.id == pkg.match.outcome_id),
        None,
    )
    quality = await run_gate(draft, outcome, pkg.subject, provider=provider)
    updated = pkg.model_copy(
        update={
            "summary": draft.summary,
            "questions": draft.questions,
            "quality": quality,
            "version": pkg.version + 1,
            "status": "review",
        }
    )
    _save_package(updated)
    return updated


def approve(package_id: str, acknowledged_warnings: bool = False) -> Package:
    """Kalite kararına göre paketi onaylar; REJECT veya onaysız REVIEW paketlerde 409 döner."""
    pkg = get(package_id)
    if pkg.quality is None:
        raise ConflictError("Kalite raporu olmayan paket onaylanamaz.", {"id": package_id})
    if pkg.quality.verdict == "REJECT":
        if any(c.id == "ANSWER" and c.status == "FAIL" for c in pkg.quality.checks):
            raise ConflictError(
                "Her sorunun tek bir doğru seçeneği olmalı ve cevap anahtarı onu göstermeli. "
                "Paketi düzeltip yeniden denetleyin.",
                {"id": package_id},
            )
        raise ConflictError(
            "Reddedilen paket onaylanamaz; önce düzeltin veya yeniden üretin.",
            {"id": package_id},
        )
    if pkg.quality.verdict == "REVIEW" and not acknowledged_warnings:
        raise ConflictError(
            "Uyarılar onaylanmadan inceleme paketleri yayınlanamaz.",
            {"id": package_id},
        )

    approved = pkg.model_copy(update={"status": "approved"})
    _save_package(
        approved,
        approved_at=datetime.now(UTC).isoformat(),
        acknowledged_warnings=acknowledged_warnings,
    )
    return approved


def reject(package_id: str, reason: str) -> Package:
    """Paketi öğretmen gerekçesiyle reddedilmiş olarak işaretler."""
    pkg = get(package_id)
    cleaned = reason.strip()
    if not cleaned:
        raise ValidationFailedError("Red gerekçesi boş olamaz.")

    rejected = pkg.model_copy(update={"status": "rejected"})
    _save_package(rejected, reject_reason=cleaned)
    return rejected
