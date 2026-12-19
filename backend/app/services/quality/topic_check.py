import json
import re
from typing import Literal

from pydantic import BaseModel

from app.ai import AIBadOutputError, AIProvider, AIUnavailableError, get_provider
from app.schemas.common import CheckId
from app.schemas.package import CheckResult, Finding, PackageDraft
from app.services.quality.base import CheckContext, iter_package_texts, lower_tr


class _TopicCheckResponse(BaseModel):
    status: Literal["PASS", "FAIL", "UNKNOWN"]
    evidence: str = ""
    reason: str = ""


def _find_exact_quote(pkg: PackageDraft, quote: str) -> str | None:
    parts = [re.escape(part) for part in lower_tr(quote.strip()).split()]
    if not parts:
        return None
    pattern = re.compile(r"\s+".join(parts))
    for text in iter_package_texts(pkg):
        match = pattern.search(lower_tr(text))
        if match is not None:
            return text[match.start() : match.end()]
    return None


async def run_topic_check(
    pkg: PackageDraft,
    ctx: CheckContext,
    provider: AIProvider | None = None,
) -> tuple[CheckResult, bool]:
    """Paketin verilen kazanımı işleyip işlemediğini cevap anahtarsız denetler."""
    questions_without_answers = [
        {"id": q.id, "text": q.text, "choices": q.choices} for q in pkg.questions
    ]
    outcome_text = ctx.outcome.text if ctx.outcome is not None else (pkg.match.outcome_id or "")
    active_provider = provider or get_provider(ctx.settings)

    try:
        resp = await active_provider.complete_json(
            "topic_check",
            "topic_check",
            {
                "outcome_text": outcome_text,
                "summary": pkg.summary,
                "questions_json": json.dumps(questions_without_answers, ensure_ascii=False),
            },
            _TopicCheckResponse,
        )
    except AIUnavailableError:
        return (
            CheckResult(
                id="OUTCOME",
                status="UNKNOWN",
                findings=[
                    Finding(
                        message=(
                            "Konu uyumu yapay zekâya ulaşılamadığı için denetlenemedi; "
                            "öğretmen incelemesi gerekir."
                        ),
                        evidence=pkg.summary[:80],
                    )
                ],
            ),
            True,
        )
    except AIBadOutputError:
        return (
            CheckResult(
                id="OUTCOME",
                status="UNKNOWN",
                findings=[
                    Finding(
                        message="Konu uyumu yanıtı geçersiz olduğu için doğrulanamadı.",
                        evidence=pkg.summary[:80],
                    )
                ],
            ),
            False,
        )

    if resp.status == "PASS":
        return CheckResult(id="OUTCOME", status="PASS", findings=[]), False

    if resp.status == "FAIL":
        exact = _find_exact_quote(pkg, resp.evidence)
        if exact is not None:
            return (
                CheckResult(
                    id="OUTCOME",
                    status="FAIL",
                    findings=[
                        Finding(
                            message=resp.reason or "Paket verilen kazanımla uyumlu değil.",
                            evidence=exact,
                        )
                    ],
                ),
                False,
            )
        return (
            CheckResult(
                id="OUTCOME",
                status="UNKNOWN",
                findings=[
                    Finding(
                        message=(
                            "Konu uyumu uyarısı verildi ancak alıntı pakette birebir bulunamadı; "
                            "öğretmen kontrolü gerekir."
                        ),
                        evidence=pkg.summary[:80],
                    )
                ],
            ),
            False,
        )

    return (
        CheckResult(
            id="OUTCOME",
            status="UNKNOWN",
            findings=[
                Finding(
                    message=resp.reason or "Konu uyumu hakkında kesin karar verilemedi.",
                    evidence=pkg.summary[:80],
                )
            ],
        ),
        False,
    )


class TopicCheck:
    id: CheckId = "OUTCOME"

    def __init__(self, provider: AIProvider | None = None) -> None:
        self._provider = provider

    async def run(self, pkg: PackageDraft, ctx: CheckContext) -> CheckResult:
        result, _ = await run_topic_check(pkg, ctx, provider=self._provider)
        return result
