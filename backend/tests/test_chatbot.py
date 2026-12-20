from pathlib import Path

from fastapi.testclient import TestClient

from app.main import create_app
from app.services.chatbot import retrieve_chunks

REAL_DB = Path(__file__).resolve().parents[2] / "fenbilimleri_chatbot_db" / "chroma.sqlite3"


def test_retrieve_chunks_finds_relevant_textbook_pages() -> None:
    chunks = retrieve_chunks("Bileşke kuvvet nedir?", db_path=REAL_DB)
    assert len(chunks) >= 1
    assert any("bileşke" in item.chunk.text.lower() for item in chunks)
    assert all(item.chunk.page.isdigit() and int(item.chunk.page) >= 11 for item in chunks)


def test_chat_endpoint_answers_science_questions_with_sources() -> None:
    client = TestClient(create_app())
    for question, keyword in [
        ("Bileşke kuvvet nedir?", "kuvvet"),
        ("Güneş tutulması nasıl olur?", "güneş"),
        ("Işığın yansıması nasıl gerçekleşir?", "yansı"),
    ]:
        response = client.post("/api/v1/chat/science", json={"question": question, "history": []})
        assert response.status_code == 200
        body = response.json()
        assert body["mode"] == "RAG_LOCAL"
        assert keyword in body["answer"].lower()
        assert len(body["sources"]) >= 1
        assert body["sources"][0]["page"]
        assert body["sources"][0]["excerpt"]


def test_chat_endpoint_handles_off_topic_question_gracefully() -> None:
    client = TestClient(create_app())
    response = client.post(
        "/api/v1/chat/science",
        json={"question": "qxzvplm kwytrb", "history": []},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["sources"] == []
    assert "6. sınıf Fen Bilimleri" in body["answer"]


def test_chat_endpoint_forbids_student_identity_fields() -> None:
    client = TestClient(create_app())
    response = client.post(
        "/api/v1/chat/science",
        json={"question": "Bileşke kuvvet nedir?", "student_name": "Ali"},
    )
    assert response.status_code == 422


def test_retrieve_chunks_returns_empty_when_db_missing(tmp_path: Path) -> None:
    assert retrieve_chunks("Bileşke kuvvet nedir?", db_path=tmp_path / "missing.sqlite3") == []
