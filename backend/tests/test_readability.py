from app.schemas.package import MatchResult, PackageDraft, Question
from app.services.quality import CheckContext, LanguageCheck, analyze_readability
from app.services.quality.readability import split_sentences


def _draft(summary: str, reading_level: str = "simple") -> PackageDraft:
    return PackageDraft(
        slot_id="MON-2-6A",
        date="2026-12-14",
        subject="MATH",
        grade=6,
        match=MatchResult(outcome_id="MAT.6.1.2", confidence="high"),
        reading_level=reading_level,
        summary=summary,
        questions=[
            Question(
                id="Q1",
                text="Soru 1?",
                choices=["1", "2", "3", "4"],
                answer_index=0,
                hint="İpucu.",
                steps=["Adım."],
            ),
            Question(
                id="Q2",
                text="Soru 2?",
                choices=["1", "2", "3", "4"],
                answer_index=1,
                hint="İpucu.",
                steps=["Adım."],
            ),
            Question(
                id="Q3",
                text="Soru 3?",
                choices=["1", "2", "3", "4"],
                answer_index=2,
                hint="İpucu.",
                steps=["Adım."],
            ),
        ],
    )


def test_hand_counted_readability_metrics():
    text = "Bugün 3 ile bölünebilme öğrendik. Örnek olarak 126 sayısı 3 ile bölünür."
    metrics = analyze_readability(text)
    assert metrics.sentence_count == 2
    # 5 kelime + 7 kelime = 12 kelime
    assert metrics.word_count == 12
    assert metrics.avg_sentence_words == 6.0
    assert metrics.max_sentence_words == 7
    assert metrics.longest_sentence == "Örnek olarak 126 sayısı 3 ile bölünür"


def test_decimal_dot_does_not_split_sentence():
    text = "Pi sayısı yaklaşık 3.14 değerindedir. Çevre hesabında kullanılır."
    sentences = split_sentences(text)
    assert len(sentences) == 2
    assert sentences[0] == "Pi sayısı yaklaşık 3.14 değerindedir"


async def test_language_check_fails_on_32_word_sentence():
    long_sentence = " ".join(["kelime"] * 32) + "."
    result = await LanguageCheck().run(_draft(long_sentence), CheckContext(subject="MATH"))
    assert result.status == "FAIL"
    assert any("En uzun cümle 32 kelime" in f.message for f in result.findings)
    assert any(f.evidence in long_sentence for f in result.findings)


async def test_language_check_fails_over_180_words():
    sentences = ["Bu kısa bir cümledir."] * 46  # 46 * 4 = 184 kelime
    summary = " ".join(sentences)
    result = await LanguageCheck().run(_draft(summary), CheckContext(subject="MATH"))
    assert result.status == "FAIL"
    assert any("184 kelime" in f.message for f in result.findings)


async def test_language_check_respects_very_simple_thresholds():
    # 130 kelime (simple için PASS, very_simple için >120 FAIL)
    sentences = ["Bu kısa bir cümle."] * 32 + ["Son iki."]  # 32*4 + 2 = 130 kelime
    summary = " ".join(sentences)
    ctx = CheckContext(subject="MATH")

    simple_res = await LanguageCheck().run(_draft(summary, reading_level="simple"), ctx)
    assert simple_res.status == "PASS"

    very_simple_res = await LanguageCheck().run(_draft(summary, reading_level="very_simple"), ctx)
    assert very_simple_res.status == "FAIL"
    assert any("120" in f.message for f in very_simple_res.findings)


async def test_atesman_score_is_computed_but_does_not_fail_check():
    # Uzun çok heceli kelimeler Ateşman puanını düşürür ama kelime/cümle eşikleri içindedir.
    summary = (
        "Elektromanyetizma laboratuvarlarındaki ölçümlendirmeler karşılaştırılmıştır. "
        "Değerlendirmeler gerçekleştirilmiştir."
    )
    metrics = analyze_readability(summary)
    assert metrics.atesman_score < 50

    result = await LanguageCheck().run(_draft(summary), CheckContext(subject="SCI"))
    assert result.status == "PASS"
