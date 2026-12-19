import re
from dataclasses import dataclass

from app.schemas.common import CheckId
from app.schemas.package import CheckResult, Finding, PackageDraft
from app.services.quality.base import CheckContext

# Sayılardaki ondalık nokta (ör. 3.14) cümle sonu sayılmaz.
_SENTENCE_SPLIT_RE = re.compile(r"(?<!\d)\.(?!\d)|[!?]+|\r?\n+")
_WORD_RE = re.compile(r"\d+(?:[.,]\d+)?|[^\W\d_]+(?:['’][^\W\d_]+)?")
_TURKISH_VOWELS = frozenset("aeıioöuüAEIİOÖUÜ")


@dataclass(frozen=True)
class ReadabilityMetrics:
    """Özet metnine ait okunabilirlik ve uzunluk ölçümleri."""

    word_count: int
    sentence_count: int
    avg_sentence_words: float
    max_sentence_words: int
    longest_sentence: str
    atesman_score: float


def split_sentences(text: str) -> list[str]:
    return [part.strip() for part in _SENTENCE_SPLIT_RE.split(text) if part.strip()]


def extract_words(text: str) -> list[str]:
    return _WORD_RE.findall(text)


def _count_syllables(word: str) -> int:
    vowels = sum(1 for ch in word if ch in _TURKISH_VOWELS)
    return vowels if vowels > 0 else 1


def calculate_atesman(words: list[str], sentence_count: int) -> float:
    """Türkçe Ateşman okunabilirlik puanı; yalnız gösterge amaçlıdır, eşik değildir."""
    word_count = len(words)
    if word_count == 0 or sentence_count == 0:
        return 0.0
    syllable_count = sum(_count_syllables(word) for word in words)
    score = 198.825 - 40.175 * (syllable_count / word_count) - 2.610 * (word_count / sentence_count)
    return round(score, 2)


def analyze_readability(text: str) -> ReadabilityMetrics:
    sentences = split_sentences(text)
    words = extract_words(text)
    word_count = len(words)
    sentence_count = len(sentences)
    avg_words = round(word_count / sentence_count, 2) if sentence_count else 0.0

    longest_sentence = ""
    max_words = 0
    for sentence in sentences:
        count = len(extract_words(sentence))
        if count > max_words:
            max_words = count
            longest_sentence = sentence

    return ReadabilityMetrics(
        word_count=word_count,
        sentence_count=sentence_count,
        avg_sentence_words=avg_words,
        max_sentence_words=max_words,
        longest_sentence=longest_sentence,
        atesman_score=calculate_atesman(words, sentence_count),
    )


class LanguageCheck:
    """Özetin kelime sayısı, ortalama ve en uzun cümle sınırlarını denetler."""

    id: CheckId = "LANGUAGE"

    async def run(self, pkg: PackageDraft, ctx: CheckContext) -> CheckResult:
        metrics = analyze_readability(pkg.summary)
        sentences = split_sentences(pkg.summary)
        s = ctx.settings

        if pkg.reading_level == "very_simple":
            max_words = s.VERY_SIMPLE_MAX_SUMMARY_WORDS
            max_avg = s.VERY_SIMPLE_MAX_AVG_SENTENCE_WORDS
            max_sent = s.VERY_SIMPLE_MAX_SENTENCE_WORDS
        else:
            max_words = s.MAX_SUMMARY_WORDS
            max_avg = s.MAX_AVG_SENTENCE_WORDS
            max_sent = s.MAX_SENTENCE_WORDS

        findings: list[Finding] = []
        if metrics.word_count > max_words:
            evidence = sentences[0] if sentences else pkg.summary[:80]
            findings.append(
                Finding(
                    message=(
                        f"Özet {metrics.word_count} kelime; en fazla {max_words} kelime "
                        "olacak şekilde kısaltın."
                    ),
                    evidence=evidence,
                )
            )
        if metrics.avg_sentence_words > max_avg:
            findings.append(
                Finding(
                    message=(
                        f"Ortalama cümle uzunluğu {metrics.avg_sentence_words} kelime; "
                        f"en fazla {max_avg} kelime olacak şekilde cümleleri bölün."
                    ),
                    evidence=metrics.longest_sentence,
                )
            )
        if metrics.max_sentence_words > max_sent:
            findings.append(
                Finding(
                    message=(
                        f"En uzun cümle {metrics.max_sentence_words} kelime; "
                        f"en fazla {max_sent} kelime olacak şekilde ikiye bölün."
                    ),
                    evidence=metrics.longest_sentence,
                )
            )

        return CheckResult(
            id=self.id,
            status="FAIL" if findings else "PASS",
            findings=findings,
        )
