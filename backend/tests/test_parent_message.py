import json
import re

import pytest

from app.services.distribution import MAX_PARENT_MESSAGE_CHARS, render_parent_text
from tests.test_progress import PKG_ID, REPO_ROOT, save_contract_package

BANNED_WORDS = ("neden", "mazeret", "yine")


def _assert_safe(text: str) -> None:
    assert len(text) <= MAX_PARENT_MESSAGE_CHARS
    lowered = text.lower()
    for word in BANNED_WORDS:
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
