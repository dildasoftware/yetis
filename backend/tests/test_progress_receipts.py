from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

from app.schemas.progress import ProgressRequest
from app.services.progress import load_progress, record_answer
from tests.test_progress import PKG_ID, save_contract_package


def test_duplicate_replay_returns_original_feedback_once(client):
    save_contract_package()
    body = ProgressRequest(
        student_id="S6A-01",
        package_id=PKG_ID,
        question_id="Q1",
        choice_index=0,
        channel="school_device",
        submission_id=uuid4(),
    )
    with ThreadPoolExecutor(max_workers=2) as pool:
        first, retry = pool.map(record_answer, [body, body])
    assert first == retry and first.hint and not first.steps
    assert load_progress(body.student_id, PKG_ID).attempts == {"Q1": 1}
    changed = body.model_copy(update={"choice_index": 1})
    assert client.post("/api/v1/progress", json=changed.model_dump(mode="json")).status_code == 409
    second = record_answer(body.model_copy(update={"submission_id": uuid4()}))
    assert second.steps and second.state == "stuck"
    assert record_answer(body) == first
