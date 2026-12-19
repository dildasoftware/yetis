import json
import re
from functools import lru_cache
from typing import Any

from app.schemas.common import CheckId
from app.schemas.package import CheckResult, Finding, PackageDraft
from app.seed import SEED_DIR
from app.services.quality.base import CheckContext, find_evidence, iter_package_texts, lower_tr


@lru_cache
def load_rule_words() -> dict[str, Any]:
    path = SEED_DIR / "rule_words.json"
    return json.loads(path.read_text(encoding="utf-8"))


def _sorted_phrases(phrases: list[str]) -> list[str]:
    return sorted(phrases, key=len, reverse=True)


def _is_covered(candidate: str, seen_lower: list[str]) -> bool:
    cand_norm = lower_tr(candidate)
    return any(cand_norm in existing for existing in seen_lower)


def _compile_alternation(phrases: list[str]) -> str:
    escaped = []
    for phrase in _sorted_phrases(phrases):
        parts = [re.escape(part) for part in lower_tr(phrase.strip()).split()]
        if parts:
            escaped.append(r"\s+".join(parts))
    return "|".join(escaped)


class AccessCheck:
    """İnternet, video, yazıcı, malzeme, yetişkin veya tehlikeli deney emirlerini denetler."""

    id: CheckId = "ACCESS"

    async def run(self, pkg: PackageDraft, ctx: CheckContext) -> CheckResult:
        words = load_rule_words()
        phrase_groups: list[tuple[list[str], str]] = [
            (
                words["access"]["imperative_phrases"],
                "Bu ifade internet, malzeme, yazıcı veya yetişkin yardımı gerektirebilir; "
                "öğrencinin tek başına yapabileceği bir yönergeyle değiştirin.",
            )
        ]
        if ctx.subject == "SCI":
            phrase_groups.append(
                (
                    words["science_access"]["imperative_phrases"],
                    "Güvenlik nedeniyle evde deney veya elektrik müdahalesi istenmemelidir; "
                    "deneyi katalogdaki simülasyonla ya da yazılı gözlemle anlatın.",
                )
            )

        findings: list[Finding] = []
        seen_lower: list[str] = []
        texts = iter_package_texts(pkg)

        for phrases, message in phrase_groups:
            for phrase in _sorted_phrases(phrases):
                for text in texts:
                    evidence = find_evidence(text, phrase)
                    if evidence is None or _is_covered(evidence, seen_lower):
                        continue
                    seen_lower.append(lower_tr(evidence))
                    findings.append(Finding(message=message, evidence=evidence))

        return CheckResult(
            id=self.id,
            status="FAIL" if findings else "PASS",
            findings=findings,
        )


class VisualCheck:
    """Yalnız renkle veya yalnız şekil/görselle verilen bilgileri denetler."""

    id: CheckId = "VISUAL"

    async def run(self, pkg: PackageDraft, ctx: CheckContext) -> CheckResult:
        del ctx
        visual = load_rule_words()["visual"]
        color_alt = _compile_alternation(visual["color_words"])
        marker_alt = _compile_alternation(visual["color_markers"])
        color_marker_re = re.compile(rf"(?<!\w)(?:{color_alt})\s+(?:{marker_alt})(?:\s+\w+)?(?!\w)")
        figure_words = _sorted_phrases(visual["figure_words"])

        findings: list[Finding] = []
        seen_lower: list[str] = []

        for text in iter_package_texts(pkg):
            norm_text = lower_tr(text)
            for match in color_marker_re.finditer(norm_text):
                evidence = text[match.start() : match.end()]
                if _is_covered(evidence, seen_lower):
                    continue
                seen_lower.append(lower_tr(evidence))
                findings.append(
                    Finding(
                        message=(
                            "Bu ifade rengi görmeden hangi bilginin kullanılacağını söylemez; "
                            "siyah-beyaz baskıda da anlaşılır olacak şekilde metinde açıklayın."
                        ),
                        evidence=evidence,
                    )
                )

            for phrase in figure_words:
                evidence = find_evidence(text, phrase)
                if evidence is None or _is_covered(evidence, seen_lower):
                    continue
                seen_lower.append(lower_tr(evidence))
                findings.append(
                    Finding(
                        message=(
                            "Bu ifade şekil veya görsele bağımlıdır; gerekli bilgiyi ve "
                            "sayıları metinde açıkça yazın."
                        ),
                        evidence=evidence,
                    )
                )

        return CheckResult(
            id=self.id,
            status="FAIL" if findings else "PASS",
            findings=findings,
        )
