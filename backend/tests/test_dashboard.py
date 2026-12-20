import json

from tests.test_progress import ANSWERS, PKG_ID, REPO_ROOT, save_contract_package

DASHBOARD_URL = "/api/v1/dashboard"
DEMO_DAY = {"class_id": "6A", "date": "2026-12-14"}


def _answer(client, student: str, qid: str, correct: bool, channel: str) -> dict:
    choice = ANSWERS[qid] if correct else (ANSWERS[qid] + 1) % 4
    res = client.post(
        "/api/v1/progress",
        json={
            "student_id": student,
            "package_id": PKG_ID,
            "question_id": qid,
            "choice_index": choice,
            "channel": channel,
        },
    )
    assert res.status_code == 200
    return res.json()


def _play_demo(client) -> None:
    """Demo senaryosu adım 6: Zeynep telefonda bitirir, Ahmet okulda 9 ile bölünmede takılır."""
    for qid in ANSWERS:
        _answer(client, "S6A-02", qid, True, "app")
    _answer(client, "S6A-01", "Q1", True, "school_device")
    assert _answer(client, "S6A-01", "Q2", False, "school_device")["hint"]
    assert _answer(client, "S6A-01", "Q2", True, "school_device")["correct"]
    assert _answer(client, "S6A-01", "Q3", False, "school_device")["hint"]
    assert _answer(client, "S6A-01", "Q3", False, "school_device")["steps"]


def test_demo_scenario_steps_6_to_8(client):
    save_contract_package()
    _play_demo(client)
    body = client.get(DASHBOARD_URL, params=DEMO_DAY).json()

    states = {row["display_name"]: row["state"] for row in body["rows"]}
    assert states == {"Ahmet Y.": "stuck", "Zeynep K.": "done", "Mert A.": "not_started"}
    assert body["counts"] == {"not_started": 1, "in_progress": 0, "done": 1, "stuck": 1}

    ahmet = next(row for row in body["rows"] if row["student_id"] == "S6A-01")
    assert ahmet["stuck_on"] == ["Q3"]
    assert ahmet["stuck_on_text"] == ["Hangi sayı 9 ile tam bölünür?"]
    assert ahmet["channel"] == "school_device"

    assert [a["student_id"] for a in body["guidance_alerts"]] == ["S6A-04"]
    assert body["guidance_alerts"][0]["absent_days"] == 5


def test_dashboard_matches_contract_shape(client):
    save_contract_package()
    body = client.get(DASHBOARD_URL, params=DEMO_DAY).json()
    expected = json.loads(
        (REPO_ROOT / "docs/contracts/dashboard_2026-12-15.json").read_text("utf-8")
    )
    assert set(body) == set(expected)
    assert set(body["counts"]) == set(expected["counts"])
    assert set(body["rows"][0]) == set(expected["rows"][0])
    assert set(body["guidance_alerts"][0]) == set(expected["guidance_alerts"][0])
    assert "school_catchup" not in body


def test_question_states_shared_between_student_and_teacher(client):
    save_contract_package()
    _answer(client, "S6A-01", "Q1", False, "app")
    _answer(client, "S6A-01", "Q1", False, "app")
    _answer(client, "S6A-01", "Q3", True, "app")
    expected = {"Q1": "stuck", "Q2": "not_started", "Q3": "done"}
    for attempt in range(2):
        board = client.get(DASHBOARD_URL, params=DEMO_DAY).json()
        states = {row["student_id"]: row["question_states"] for row in board["rows"]}
        assert states["S6A-01"] == expected
        assert set(states["S6A-02"].values()) == {"not_started"}
        card = client.get("/api/v1/students/S6A-01/packages").json()[0]
        assert card["question_states"] == expected
        if attempt == 0:
            _answer(client, "S6A-01", "Q2", False, "app")
            expected["Q2"] = "in_progress"


def test_slot_without_approved_package_has_no_rows(client):
    save_contract_package(status="review")
    body = client.get(DASHBOARD_URL, params=DEMO_DAY).json()
    assert body["rows"] == []
    assert body["counts"] == {"not_started": 0, "in_progress": 0, "done": 0, "stuck": 0}
    assert [a["student_id"] for a in body["guidance_alerts"]] == ["S6A-04"]


def test_unknown_class_is_404(client):
    res = client.get(DASHBOARD_URL, params={"class_id": "7B", "date": "2026-12-14"})
    assert res.status_code == 404
