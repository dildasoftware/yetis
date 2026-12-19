from typing import Literal

from pydantic import BaseModel, model_validator

from app.ai import AIProvider, get_provider
from app.schemas.common import Subject
from app.schemas.curriculum import Outcome
from app.schemas.package import (
    CHOICE_COUNT,
    QUESTION_COUNT,
    MatchResult,
    PackageDraft,
    Question,
)

EXPECTED_QUESTION_IDS = ("Q1", "Q2", "Q3")
MAX_STEPS = 4


def _normalize_tr(text: str) -> str:
    return " ".join(text.replace("İ", "i").replace("I", "ı").lower().split())


class _GeneratedPackage(BaseModel):
    """Yapay zekâdan gelen paket içeriğinin biçim ve tutarlılık doğrulama şeması."""

    summary: str
    questions: list[Question]

    @model_validator(mode="after")
    def validate_package_shape(self) -> "_GeneratedPackage":
        if not self.summary.strip():
            raise ValueError("Özet metni boş olamaz.")
        if len(self.questions) != QUESTION_COUNT:
            raise ValueError(f"Tam {QUESTION_COUNT} soru olmalıdır.")
        if tuple(q.id for q in self.questions) != EXPECTED_QUESTION_IDS:
            raise ValueError("Soru kimlikleri sırasıyla Q1, Q2, Q3 olmalıdır.")

        for q in self.questions:
            norm_choices = [_normalize_tr(c) for c in q.choices]
            if any(not c for c in norm_choices) or len(set(norm_choices)) != CHOICE_COUNT:
                raise ValueError(f"{q.id} seçenekleri boş olamaz ve 4 farklı değer içermelidir.")

            norm_hint = _normalize_tr(q.hint)
            if not norm_hint:
                raise ValueError(f"{q.id} ipucu boş olamaz.")
            correct_choice = norm_choices[q.answer_index]
            if correct_choice in norm_hint:
                raise ValueError(f"{q.id} ipucu doğru cevabı içeremez.")

            if not (1 <= len(q.steps) <= MAX_STEPS) or any(not s.strip() for s in q.steps):
                raise ValueError(f"{q.id} çözüm adımları 1 ile {MAX_STEPS} arasında olmalıdır.")

        return self


async def generate_package(
    outcome: Outcome,
    note_text: str,
    grade: int,
    subject: Subject,
    reading_level: Literal["simple", "very_simple"] = "simple",
    provider: AIProvider | None = None,
) -> PackageDraft:
    """Kazanım ve öğretmen notundan 3 soruluk telafi paketi taslağı üretir."""
    active_provider = provider or get_provider()
    generated = await active_provider.complete_json(
        "generate_package",
        "generate_package",
        {
            "grade": str(grade),
            "subject": subject,
            "outcome_text": outcome.text,
            "note_text": note_text,
            "reading_level": reading_level,
        },
        _GeneratedPackage,
    )
    return PackageDraft(
        slot_id="",
        date="",
        subject=subject,
        grade=grade,
        match=MatchResult(
            outcome_id=outcome.id,
            confidence="high",
            evidence_quote="",
            is_estimated=False,
        ),
        reading_level=reading_level,
        summary=generated.summary.strip(),
        questions=generated.questions,
    )
