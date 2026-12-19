import json

from app.ai import AIProvider, get_provider
from app.schemas.common import Subject
from app.schemas.curriculum import Outcome
from app.schemas.package import MatchResult
from app.schemas.school import WeeklyPlan


def _normalize_tr(text: str) -> str:
    """Türkçe İ/I dönüşümü ve boşluk sıkıştırma ile metni normalleştirir."""
    return " ".join(text.replace("İ", "i").replace("I", "ı").lower().split())


def _downgrade_match() -> MatchResult:
    return MatchResult(
        outcome_id=None,
        confidence="low",
        evidence_quote="",
        is_estimated=False,
    )


async def match_outcome(
    note_text: str,
    grade: int,
    subject: Subject,
    outcomes: list[Outcome],
    provider: AIProvider | None = None,
) -> MatchResult:
    """Öğretmen notunu verilen kazanım listesinden en uygun tek kazanımla eşleştirir."""
    filtered = [o for o in outcomes if o.grade == grade and o.subject == subject]
    if not filtered or not note_text.strip():
        return _downgrade_match()

    outcomes_payload = [{"id": o.id, "text": o.text, "keywords": o.keywords} for o in filtered]
    active_provider = provider or get_provider()
    result = await active_provider.complete_json(
        "match_outcome",
        "match_outcome",
        {
            "grade": str(grade),
            "subject": subject,
            "note_text": note_text,
            "outcomes_json": json.dumps(outcomes_payload, ensure_ascii=False),
        },
        MatchResult,
    )

    valid_ids = {o.id for o in filtered}
    if result.outcome_id is None or result.outcome_id not in valid_ids:
        return _downgrade_match()

    quote = (result.evidence_quote or "").strip()
    norm_quote = _normalize_tr(quote)
    norm_note = _normalize_tr(note_text)
    if not norm_quote or norm_quote not in norm_note:
        return _downgrade_match()

    return MatchResult(
        outcome_id=result.outcome_id,
        confidence=result.confidence,
        evidence_quote=quote,
        is_estimated=False,
    )


def match_from_weekly_plan(
    weekly_plans: list[WeeklyPlan],
    grade: int,
    subject: Subject,
) -> MatchResult:
    """Not yoksa haftalık plandaki ilk kazanımı tahmini olarak döndürür."""
    for plan in weekly_plans:
        if plan.grade == grade and plan.subject == subject and plan.outcome_ids:
            return MatchResult(
                outcome_id=plan.outcome_ids[0],
                confidence="low",
                evidence_quote="",
                is_estimated=True,
            )
    return MatchResult(
        outcome_id=None,
        confidence="low",
        evidence_quote="",
        is_estimated=True,
    )


def keyword_match(
    note_text: str,
    outcomes: list[Outcome],
    grade: int | None = None,
    subject: Subject | None = None,
) -> MatchResult:
    """Ölçüm karşılaştırması (T-26) için yapay zekâsız anahtar kelime taban çizgisi."""
    candidates = [
        o
        for o in outcomes
        if (grade is None or o.grade == grade) and (subject is None or o.subject == subject)
    ]
    norm_note = _normalize_tr(note_text)
    if not candidates or not norm_note:
        return _downgrade_match()

    best_outcome: Outcome | None = None
    best_hits: list[str] = []
    for outcome in candidates:
        hits = [kw for kw in outcome.keywords if _normalize_tr(kw) in norm_note]
        if len(hits) > len(best_hits):
            best_outcome = outcome
            best_hits = hits

    if best_outcome is None or not best_hits:
        return _downgrade_match()

    confidence = "medium" if len(best_hits) >= 2 else "low"
    return MatchResult(
        outcome_id=best_outcome.id,
        confidence=confidence,
        evidence_quote=best_hits[0],
        is_estimated=False,
    )
