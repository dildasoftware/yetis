import json
import re

import pytest

from app.config import get_settings
from app.services.distribution import MAX_PARENT_MESSAGE_CHARS, render_parent_text
from app.services.parent_templates import FORBIDDEN_WORDS, render_f26_message
from tests.test_progress import PKG_ID, REPO_ROOT, save_contract_package

BANNED_WORDS = ("neden", "mazeret", "yine")


def _assert_safe(text: str) -> None:
    assert len(text) <= MAX_PARENT_MESSAGE_CHARS
    lowered = text.replace("I", "ı").replace("İ", "i").lower()
    for word in BANNED_WORDS:
        assert not re.search(rf"\b{word}", lowered), word


def _assert_f26_safe(text: str) -> None:
    assert len(text) <= MAX_PARENT_MESSAGE_CHARS
    lowered = text.replace("I", "ı").replace("İ", "i").lower()
    for word in FORBIDDEN_WORDS:
        assert not re.search(rf"\b{word}", lowered), word


def test_parent_message_matches_contract_shape(client):
    save_contract_package()
    res = client.get(f"/api/v1/packages/{PKG_ID}/parent-message", params={"student_id": "S6A-01"})
    assert res.status_code == 200
    body = res.json()
    expected = json.loads((REPO_ROOT / "docs/contracts/parent_message.json").read_text("utf-8"))
    assert set(body) == set(expected)
    assert body["char_count"] == len(body["text"])
    assert body["absent_days_this_month"] is None
    assert "matematik" in body["text"]
    assert "bölünebilme kriterleri" in body["text"]
    assert "Yetiş uygulamasında" in body["text"] and "okuldan" in body["text"]
    _assert_safe(body["text"])


@pytest.mark.parametrize("subject", ["MATH", "SCI"])
def test_long_topic_is_shortened_to_fit(subject):
    text = render_parent_text(subject, "Çok uzun bir konu adı " * 30)
    assert len(text) <= MAX_PARENT_MESSAGE_CHARS
    assert "…" in text
    _assert_safe(text)


def test_missing_topic_still_reads_well():
    text = render_parent_text("SCI", "")
    assert text.startswith("Sayın veli, çocuğunuz fen bilimleri dersini kaçırdı.")
    _assert_safe(text)


def test_turkish_capital_i_is_lowered_correctly():
    assert "ısı ve iletim" in render_parent_text("SCI", "ISI VE İLETİM")


def test_unknown_student_or_package_is_404(client):
    save_contract_package()
    url = f"/api/v1/packages/{PKG_ID}/parent-message"
    assert client.get(url, params={"student_id": "S9X-99"}).status_code == 404
    missing = "/api/v1/packages/PKG-YOK/parent-message"
    assert client.get(missing, params={"student_id": "S6A-01"}).status_code == 404


def test_f26_short_and_guidance_messages(client, monkeypatch):
    monkeypatch.setenv("FEATURE_PARENT_ABSENCE_COUNT", "1")
    get_settings.cache_clear()
    save_contract_package()

    ahmet_res = client.get(
        f"/api/v1/packages/{PKG_ID}/parent-message",
        params={"student_id": "S6A-01"},
    )
    assert ahmet_res.status_code == 200
    ahmet = ahmet_res.json()
    assert ahmet["absent_days_this_month"] == 1
    assert ahmet["char_count"] == len(ahmet["text"])
    assert "Ahmet Y. bu ay 1 gün derslere katılamadı." in ahmet["text"]
    assert "basılı paketi okuldan alabilirsiniz." in ahmet["text"]
    assert "(Matematik)" in ahmet["text"]
    _assert_f26_safe(ahmet["text"])

    elif_res = client.get(
        f"/api/v1/packages/{PKG_ID}/parent-message",
        params={"student_id": "S6A-04"},
    )
    assert elif_res.status_code == 200
    elif_body = elif_res.json()
    assert elif_body["absent_days_this_month"] == 5
    assert elif_body["char_count"] == len(elif_body["text"])
    assert "Elif D. bu ay 5 gün derslere katılamadı." in elif_body["text"]
    assert "rehberlik servisiyle yüz yüze görüşebilirsiniz." in elif_body["text"]
    _assert_f26_safe(elif_body["text"])


def test_f26_caps_topics_at_three_and_appends_more_count():
    topics = [
        ("Yoğunluk", "SCI"),
        ("Isınma ve soğuma", "SCI"),
        ("Çarpanlar", "MATH"),
        ("Bölünebilme", "MATH"),
        ("Asal sayılar", "MATH"),
    ]
    text = render_f26_message("Can Ö.", 4, topics, is_guidance=False)
    assert "Yoğunluk, Isınma ve soğuma, Çarpanlar ve 2 konu daha" in text
    assert "(Fen Bilimleri ve Matematik)" in text
    _assert_f26_safe(text)


def test_f26_long_topics_and_name_stay_within_300_chars():
    long_topics = [
        ("Çok uzun bir fen bilimleri konu başlığı " * 5, "SCI"),
        ("Başka bir matematik konu başlığı " * 5, "MATH"),
        ("Üçüncü konu", "MATH"),
        ("Dördüncü konu", "SCI"),
    ]
    text = render_f26_message("Ayşegül Uzunsoyadı T.", 12, long_topics, is_guidance=True)
    assert len(text) <= MAX_PARENT_MESSAGE_CHARS
    assert "…" in text
    _assert_f26_safe(text)
