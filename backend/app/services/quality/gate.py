import asyncio
from datetime import UTC, datetime

from app.ai import AIProvider, DemoAIProvider, get_provider
from app.config import Settings, get_settings
from app.schemas.common import QualityMode, Subject, Verdict
from app.schemas.curriculum import Outcome
from app.schemas.package import CheckResult, PackageDraft, QualityReport
from app.services.quality.answer_check import run_answer_check
from app.services.quality.base import CheckContext
from app.services.quality.readability import LanguageCheck
from app.services.quality.rules import AccessCheck, VisualCheck
from app.services.quality.topic_check import run_topic_check


def decide(checks: list[CheckResult], mode: QualityMode) -> Verdict:
    """Kalite kapısı karar kuralı: saf fonksiyon, yan etkisiz."""
    if any(check.id in ("OUTCOME", "ANSWER") and check.status == "FAIL" for check in checks):
        return "REJECT"
    if mode == "RULES":
        return "REVIEW"
    if not checks or any(check.status != "PASS" for check in checks):
        return "REVIEW"
    return "PASS"


async def run_gate(
    pkg: PackageDraft,
    outcome: Outcome | None,
    subject: Subject,
    provider: AIProvider | None = None,
    settings: Settings | None = None,
) -> QualityReport:
    """Beş kontrolü paralel çalıştırıp karar kuralıyla `QualityReport` üretir."""
    active_settings = settings or get_settings()
    active_provider = provider or get_provider(active_settings)
    ctx = CheckContext(subject=subject, outcome=outcome, settings=active_settings)

    (
        (answer_res, answer_unavail),
        (topic_res, topic_unavail),
        access_res,
        language_res,
        visual_res,
    ) = await asyncio.gather(
        run_answer_check(pkg, ctx, provider=active_provider),
        run_topic_check(pkg, ctx, provider=active_provider),
        AccessCheck().run(pkg, ctx),
        LanguageCheck().run(pkg, ctx),
        VisualCheck().run(pkg, ctx),
    )

    if answer_unavail or topic_unavail:
        mode: QualityMode = "RULES"
    elif isinstance(active_provider, DemoAIProvider) or (
        provider is None and active_settings.DEMO_MODE
    ):
        mode = "DEMO"
    else:
        mode = "LIVE"

    checks = [answer_res, topic_res, access_res, language_res, visual_res]
    return QualityReport(
        verdict=decide(checks, mode),
        mode=mode,
        checks=checks,
        checked_at=datetime.now(UTC),
    )
