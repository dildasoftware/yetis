import secrets
from pathlib import Path
from typing import TypeVar

import pytest
from fastapi.testclient import TestClient
from pydantic import BaseModel, SecretStr

from app.ai import LiveAIProvider
from app.config import get_settings
from app.main import create_app
from app.routers.chatbot import get_ai_provider
from app.schemas.chatbot import ChatRequest
from app.security import require_live_pin
from app.services.chatbot import answer_question, load_vocabulary, retrieve_chunks, safe_question
from app.services.school_auth import provision_member
from tests.school_client import teacher_client

REAL_DB = Path(__file__).resolve().parents[2] / "fenbilimleri_chatbot_db" / "chroma.sqlite3"
BASE = "/api/v1"
CHAT_PATH = BASE + "/chat/science"
SID = "S6A-01"
PERSONAL_QUESTION = (
    "Ben Zeynep Yıldırım, numaram 0532 111 22 33, e-postam zeynep.yildirim@ornek.com, "
    "okul numaram S6A-01, bileşke kuvvet nedir?"
)

T = TypeVar("T", bound=BaseModel)


class CapturingProvider(LiveAIProvider):
    """Canlı sağlayıcı yerine geçer; modele giden değişkenleri yakalar."""

    def __init__(self) -> None:
        super().__init__(settings=get_settings())
        self.calls: list[dict[str, str]] = []

    async def complete_json(
        self,
        task: str,
        prompt_name: str,
        variables: dict[str, str],
        schema: type[T],
    ) -> T:
        self.calls.append(dict(variables))
        return schema.model_validate({"answer": "Bileşke kuvvet net kuvvettir (s. 56)."})


def test_retrieve_chunks_finds_relevant_textbook_pages() -> None:
    chunks = retrieve_chunks("Bileşke kuvvet nedir?", db_path=REAL_DB)
    assert len(chunks) >= 1
    assert any("bileşke" in item.chunk.text.lower() for item in chunks)
    assert all(item.chunk.page.isdigit() and int(item.chunk.page) >= 11 for item in chunks)


def test_chat_endpoint_answers_science_questions_with_sources() -> None:
    with teacher_client(create_app()) as client:
        for question, keyword in [
            ("Bileşke kuvvet nedir?", "kuvvet"),
            ("Güneş tutulması nasıl olur?", "güneş"),
            ("Işığın yansıması nasıl gerçekleşir?", "yansı"),
        ]:
            response = client.post(CHAT_PATH, json={"question": question})
            assert response.status_code == 200
            body = response.json()
            assert body["mode"] == "RAG_LOCAL"
            assert keyword in body["answer"].lower()
            assert len(body["sources"]) >= 1
            assert body["sources"][0]["page"]
            assert body["sources"][0]["excerpt"]


def test_chat_endpoint_handles_off_topic_question_gracefully() -> None:
    with teacher_client(create_app()) as client:
        response = client.post(CHAT_PATH, json={"question": "qxzvplm kwytrb"})
    assert response.status_code == 200
    body = response.json()
    assert body["sources"] == []
    assert "6. sınıf Fen Bilimleri" in body["answer"]


def test_chat_endpoint_requires_session() -> None:
    with TestClient(create_app(), base_url="https://school.test") as client:
        response = client.post(CHAT_PATH, json={"question": "Bileşke kuvvet nedir?"})
    assert response.status_code == 401


def test_chat_endpoint_rejects_parent_session() -> None:
    pin = secrets.token_urlsafe()
    with TestClient(create_app(), base_url="https://school.test") as client:
        provision_member("parent", SID, SecretStr(pin))
        assert client.post(
            BASE + "/auth/login", json={"role": "parent", "student_id": SID, "pin": pin}
        ).is_success
        response = client.post(CHAT_PATH, json={"question": "Bileşke kuvvet nedir?"})
    assert response.status_code == 403


def test_chat_endpoint_allows_student_session() -> None:
    pin = secrets.token_urlsafe()
    app = create_app()
    provider = CapturingProvider()
    app.dependency_overrides[require_live_pin] = lambda: True
    app.dependency_overrides[get_ai_provider] = lambda: provider
    with TestClient(app, base_url="https://school.test") as client:
        provision_member("student", SID, SecretStr(pin))
        assert client.post(
            BASE + "/auth/login", json={"role": "student", "student_id": SID, "pin": pin}
        ).is_success
        response = client.post(CHAT_PATH, json={"question": "Bileşke kuvvet nedir?"})
    assert response.status_code == 200
    body = response.json()
    assert body["mode"] == "RAG_LOCAL"
    assert len(body["sources"]) >= 1
    assert provider.calls == []


def test_chat_endpoint_allows_teacher_session() -> None:
    with teacher_client(create_app()) as client:
        response = client.post(CHAT_PATH, json={"question": "Bileşke kuvvet nedir?"})
    assert response.status_code == 200
    assert response.json()["mode"] == "RAG_LOCAL"


def test_chat_endpoint_rejects_history_field() -> None:
    with teacher_client(create_app()) as client:
        response = client.post(
            CHAT_PATH,
            json={
                "question": "Bileşke kuvvet nedir?",
                "history": [{"role": "user", "content": "Merhaba"}],
            },
        )
    assert response.status_code == 422


def test_chat_endpoint_forbids_student_identity_fields() -> None:
    with teacher_client(create_app()) as client:
        response = client.post(
            CHAT_PATH,
            json={"question": "Bileşke kuvvet nedir?", "student_name": "Ali"},
        )
    assert response.status_code == 422


def test_safe_question_keeps_only_textbook_keywords() -> None:
    vocabulary = load_vocabulary(REAL_DB)
    if not vocabulary:
        pytest.skip("Ders kitabı veritabanı bulunamadı.")

    result = safe_question(PERSONAL_QUESTION, vocabulary)
    tokens = result.split()

    assert "bileşke" in tokens
    assert "kuvvet" in tokens
    assert "nedir" in tokens
    for leaked in ("zeynep", "yıldırım", "0532", "s6a", "ornek", "com"):
        assert leaked not in result
    assert not any(char.isdigit() for char in result)


async def test_live_path_sends_only_textbook_keywords_to_provider() -> None:
    if not load_vocabulary(REAL_DB):
        pytest.skip("Ders kitabı veritabanı bulunamadı.")

    provider = CapturingProvider()
    response = await answer_question(
        ChatRequest(question=PERSONAL_QUESTION),
        provider=provider,
        allow_live=True,
        db_path=REAL_DB,
    )

    assert response.mode == "LIVE"
    assert len(provider.calls) == 1
    params = provider.calls[0]
    assert "history_text" not in params
    assert "context_text" in params
    question = params["question"]
    assert "bileşke" in question
    for leaked in ("zeynep", "yıldırım", "0532", "s6a", "ornek", "com"):
        assert leaked not in question
    assert not any(char.isdigit() for char in question)


def test_retrieve_chunks_returns_empty_when_db_missing(tmp_path: Path) -> None:
    assert retrieve_chunks("Bileşke kuvvet nedir?", db_path=tmp_path / "missing.sqlite3") == []
