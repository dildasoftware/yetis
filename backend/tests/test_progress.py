import json
from pathlib import Path

import pytest

from app.errors import NotFoundError
from app.schemas.package import Package
from app.schemas.progress import ProgressRequest
from app.services import catalog, packages, progress

REPO_ROOT = Path(__file__).resolve().parents[2]
PKG_ID = "PKG-2026-12-14-MON-2-6A"
ANSWERS = {"Q1": 1, "Q2": 2, "Q3": 0}  # package_approved.json cevap anahtarı


def save_contract_package(status: str = "approved") -> Package:
    raw = json.loads((REPO_ROOT / "docs/contracts/package_approved.json").read_text("utf-8"))
    pkg = Package.model_validate(raw).model_copy(update={"status": status})
    packages._save_package(pkg)
    return pkg


def answer(student: str, qid: str, *, correct: bool, channel: str = "app"):
    choice = ANSWERS[qid] if correct else (ANSWERS[qid] + 1) % 4
    req = ProgressRequest(
        student_id=student,
        package_id=PKG_ID,
        question_id=qid,
        choice_index=choice,
        channel=channel,
    )
    return progress.record_answer(req)


@pytest.fixture
def approved(isolated_settings):
    from app.db import init_db

    init_db()
    return save_contract_package()


def test_correct_answer_has_no_hint_or_steps(approved):
    res = answer("S6A-02", "Q1", correct=True)
    assert (res.correct, res.hint, res.steps, res.state) == (True, None, None, "in_progress")


def test_first_wrong_gives_hint(approved):
    res = answer("S6A-01", "Q3", correct=False)
    assert res.correct is False
    assert res.hint == approved.questions[2].hint
    assert res.steps is None


def test_second_wrong_on_same_question_gives_steps(approved):
    answer("S6A-01", "Q3", correct=False)
    res = answer("S6A-01", "Q3", correct=False)
    assert res.hint is None
    assert res.steps == approved.questions[2].steps


def test_three_solved_questions_is_done(approved):
    answer("S6A-02", "Q1", correct=True)
    answer("S6A-02", "Q2", correct=True)
    res = answer("S6A-02", "Q3", correct=True)
    assert res.state == "done"


def test_one_stuck_question_is_stuck(approved):
    answer("S6A-01", "Q3", correct=False)
    res = answer("S6A-01", "Q3", correct=False)
    assert res.state == "stuck"
    assert progress.load_progress("S6A-01", PKG_ID).stuck_on == ["Q3"]


def test_hint_then_correct_is_not_stuck(approved):
    answer("S6A-01", "Q2", correct=False)
    res = answer("S6A-01", "Q2", correct=True)
    assert res.state == "in_progress"


def test_stuck_beats_done(approved):
    answer("S6A-01", "Q1", correct=True)
    answer("S6A-01", "Q2", correct=True)
    answer("S6A-01", "Q3", correct=False)
    res = answer("S6A-01", "Q3", correct=False)
    assert res.state == "stuck"


def test_stuck_on_lists_every_stuck_question(approved):
    for qid in ("Q2", "Q3"):
        answer("S6A-01", qid, correct=False)
        answer("S6A-01", qid, correct=False)
    assert progress.load_progress("S6A-01", PKG_ID).stuck_on == ["Q2", "Q3"]


def test_first_request_writes_opened_at_and_channel(approved):
    answer("S6A-01", "Q1", correct=True, channel="school_device")
    first = progress.load_progress("S6A-01", PKG_ID)
    answer("S6A-01", "Q2", correct=True, channel="app")
    later = progress.load_progress("S6A-01", PKG_ID)
    assert first.opened_at is not None
    assert later.opened_at == first.opened_at
    assert later.channel == "school_device"


def test_unapproved_package_is_hidden(isolated_settings):
    from app.db import init_db

    init_db()
    save_contract_package(status="review")
    with pytest.raises(NotFoundError):
        answer("S6A-01", "Q1", correct=True)
    assert progress.student_packages("S6A-01") == []


def test_progress_api_errors(client):
    save_contract_package(status="review")
    body = {
        "student_id": "S6A-01",
        "package_id": PKG_ID,
        "question_id": "Q1",
        "choice_index": 1,
        "channel": "app",
    }
    assert client.post("/api/v1/progress", json=body).status_code == 404
    save_contract_package()
    bad_q = client.post("/api/v1/progress", json={**body, "question_id": "Q9"})
    assert bad_q.status_code == 422
    bad_choice = client.post("/api/v1/progress", json={**body, "choice_index": 7})
    assert bad_choice.status_code == 422


def test_student_packages_matches_contract(client):
    save_contract_package()
    res = client.get("/api/v1/students/S6A-01/packages")
    assert res.status_code == 200
    expected = json.loads(
        (REPO_ROOT / "docs/contracts/student_packages_S6A-01.json").read_text("utf-8")
    )
    assert [set(card) for card in res.json()] == [set(card) for card in expected]
    card = res.json()[0]
    assert (card["package_id"], card["state"], card["outcome_id"]) == (
        PKG_ID,
        "not_started",
        "MAT.6.1.2",
    )


def test_student_not_absent_sees_no_package(client):
    save_contract_package()
    assert client.get("/api/v1/students/S6A-10/packages").json() == []


def test_unknown_student_is_404(client):
    assert client.get("/api/v1/students/S9X-99/packages").status_code == 404


def test_weekly_topic_follows_package_week():
    assert catalog.weekly_topic(6, "MATH", "2026-12-21") == ""
    assert catalog.weekly_topic(6, "MATH", "2026-12-14") == "Bölünebilme Kriterleri"
    assert (
        catalog.weekly_topic(6, "MATH", "2026-12-08") == "Bir Doğal Sayının Çarpanları ve Katları"
    )


def test_content_links_flag_off_returns_empty(client):
    assert client.get("/api/v1/content-links", params={"outcome_id": "MAT.6.1.2"}).json() == []


def test_content_links_only_verified_priority_and_max_two(monkeypatch):
    from app import seed
    from app.config import get_settings
    from app.schemas.curriculum import ContentLink

    monkeypatch.setenv("FEATURE_CONTENT_LINKS", "1")
    get_settings.cache_clear()

    def link(id_: str, kind: str, verified: bool) -> ContentLink:
        return ContentLink(
            id=id_,
            outcome_ids=["MAT.6.1.2"],
            kind=kind,
            provider="x",
            title="x",
            url="https://example.org",
            verified_by="Batuhan" if verified else None,
            verified_on="2026-12-19" if verified else None,
        )

    fake = [
        link("V", "video_link", True),
        link("E", "eba_link", True),
        link("S-unverified", "simulation_embed", False),
        link("M", "mebi_link", True),
    ]
    monkeypatch.setattr(seed, "load_catalog", lambda: fake)
    assert [item.id for item in catalog.content_links("MAT.6.1.2")] == ["M", "E"]
    assert catalog.content_links("FB.6.6.1") == []


def test_journey_resumes_only_assigned_student_answers(approved, monkeypatch):
    from app.config import get_settings

    assert "solved_question_ids" not in progress.student_packages("S6A-01")[0].model_dump(
        exclude_unset=True
    )
    monkeypatch.setenv("FEATURE_JOURNEY", "1")
    get_settings.cache_clear()
    answer("S6A-01", "Q1", correct=True)
    answer("S6A-01", "Q2", correct=False)
    assert progress.student_packages("S6A-01")[0].solved_question_ids == ["Q1"]
    assert progress.student_packages("S6A-02")[0].solved_question_ids == []
