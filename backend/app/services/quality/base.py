import re
from dataclasses import dataclass, field
from typing import Protocol

from app.config import Settings, get_settings
from app.schemas.common import CheckId, Subject
from app.schemas.curriculum import Outcome
from app.schemas.package import CheckResult, PackageDraft


@dataclass(frozen=True)
class CheckContext:
    """Kalite kapısı kontrollerinin çalıştığı bağlam."""

    subject: Subject
    outcome: Outcome | None = None
    settings: Settings = field(default_factory=get_settings)


class Check(Protocol):
    id: CheckId

    async def run(self, pkg: PackageDraft, ctx: CheckContext) -> CheckResult: ...


def lower_tr(text: str) -> str:
    """İ/I dönüşümünü karakter uzunluğunu koruyarak Türkçe küçük harfe çevirir."""
    return text.replace("İ", "i").replace("I", "ı").lower()


def _phrase_pattern(phrase: str) -> re.Pattern[str]:
    parts = [re.escape(part) for part in lower_tr(phrase.strip()).split()]
    body = r"\s+".join(parts)
    # Kök eşleşmesini (ör. "araştır" -> "araştırdı") önlemek için kelime sınırı zorlanır.
    return re.compile(rf"(?<!\w){body}(?!\w)")


def find_evidence(text: str, phrase: str) -> str | None:
    """İfadeyi kelime sınırıyla arar ve paketteki özgün dilimi aynen döndürür."""
    cleaned = phrase.strip()
    if not text or not cleaned:
        return None
    match = _phrase_pattern(cleaned).search(lower_tr(text))
    if match is None:
        return None
    return text[match.start() : match.end()]


def iter_package_texts(pkg: PackageDraft) -> list[str]:
    """Taranacak paket metinlerini (özet, soru, seçenek, ipucu, adım) döndürür."""
    texts = [pkg.summary]
    for q in pkg.questions:
        texts.append(q.text)
        texts.extend(q.choices)
        texts.append(q.hint)
        texts.extend(q.steps)
    return texts
