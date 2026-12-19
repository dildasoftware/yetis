import pytest
from pydantic import ValidationError

from app.schemas import (
    DashboardResponse,
    MissedResponse,
    Outcome,
    Package,
    ProgressResponse,
    Question,
)

# Belge 8.2'deki örnek paket (ikinci ve üçüncü soru örnek için eklendi).
EXAMPLE_QUESTION = {
    "id": "Q1",
    "type": "choice",
    "text": "Hangi sayı 3 ile tam bölünür?",
    "choices": ["214", "315", "422", "106"],
    "answer_index": 1,
    "hint": "Her sayının rakamlarını topla.",
    "steps": ["3 + 1 + 5 = 9.", "9, 3'e tam bölünür.", "Cevap: 315."],
}

EXAMPLE_PACKAGE = {
    "id": "PKG-2026-12-14-MON-2-6A",
    "slot_id": "MON-2-6A",
    "date": "2026-12-14",
    "subject": "MATH",
    "grade": 6,
    "match": {
        "outcome_id": "MAT.6.1.2",
        "confidence": "high",
        "evidence_quote": "3 ile bölünebilme",
        "is_estimated": False,
    },
    "reading_level": "simple",
    "summary": "Bir sayının rakamlarını topla. Toplam 3'e tam bölünüyorsa sayı da 3'e tam bölünür.",
    "questions": [
        EXAMPLE_QUESTION,
        {**EXAMPLE_QUESTION, "id": "Q2"},
        {**EXAMPLE_QUESTION, "id": "Q3"},
    ],
    "content_link_ids": ["CL-MATH-01"],
    "status": "review",
    "version": 1,
    "quality": {
        "verdict": "REVIEW",
        "mode": "LIVE",
        "checks": [
            {"id": "ANSWER", "status": "PASS", "findings": []},
            {"id": "OUTCOME", "status": "PASS", "findings": []},
            {"id": "ACCESS", "status": "PASS", "findings": []},
            {"id": "LANGUAGE", "status": "PASS", "findings": []},
            {
                "id": "VISUAL",
                "status": "FAIL",
                "findings": [
                    {
                        "message": "Bilgi yalnız renkle veriliyor; siyah-beyaz baskıda kaybolur.",
                        "evidence": "kırmızıyla gösterilen rakamları",
                    }
                ],
            },
        ],
        "checked_at": "2026-12-14T11:05:00+03:00",
    },
}


def test_example_package_validates():
    package = Package.model_validate(EXAMPLE_PACKAGE)
    assert package.match.outcome_id == "MAT.6.1.2"
    assert package.quality is not None
    assert package.quality.verdict == "REVIEW"


@pytest.mark.parametrize("count", [3, 5])
def test_choice_count_must_be_four(count):
    bad = {**EXAMPLE_QUESTION, "choices": [str(i) for i in range(count)]}
    with pytest.raises(ValidationError):
        Question.model_validate(bad)


@pytest.mark.parametrize("index", [-1, 4])
def test_answer_index_must_be_in_range(index):
    with pytest.raises(ValidationError):
        Question.model_validate({**EXAMPLE_QUESTION, "answer_index": index})


def test_package_needs_exactly_three_questions():
    bad = {**EXAMPLE_PACKAGE, "questions": [EXAMPLE_QUESTION]}
    with pytest.raises(ValidationError):
        Package.model_validate(bad)


def test_unknown_check_id_is_rejected():
    bad = {**EXAMPLE_PACKAGE}
    bad["quality"] = {
        **EXAMPLE_PACKAGE["quality"],
        "checks": [{"id": "MAGIC", "status": "PASS", "findings": []}],
    }
    with pytest.raises(ValidationError):
        Package.model_validate(bad)


def test_missed_response_shape():
    response = MissedResponse.model_validate(
        {
            "class_id": "6A",
            "date": "2026-12-14",
            "slots": [
                {
                    "slot_id": "MON-2-6A",
                    "day": "MON",
                    "period": 2,
                    "subject": "MATH",
                    "teacher_id": "TCH-MATH-1",
                    "absent_students": [
                        {
                            "id": "S6A-04",
                            "display_name": "Elif D.",
                            "absent_streak": 5,
                            "over_threshold": True,
                        }
                    ],
                    "note": None,
                    "package": None,
                }
            ],
        }
    )
    assert response.slots[0].absent_students[0].over_threshold is True


def test_progress_response_and_dashboard_shape():
    wrong = ProgressResponse.model_validate(
        {
            "correct": False,
            "hint": "Her sayının rakamlarını topla.",
            "steps": None,
            "state": "in_progress",
        }
    )
    assert wrong.steps is None
    dashboard = DashboardResponse.model_validate(
        {
            "class_id": "6A",
            "date": "2026-12-15",
            "counts": {"not_started": 1, "in_progress": 0, "done": 1, "stuck": 1},
            "rows": [],
            "guidance_alerts": [],
        }
    )
    assert dashboard.school_catchup is None


def test_outcome_requires_source_fields():
    with pytest.raises(ValidationError):
        Outcome.model_validate({"id": "MAT.6.1.2"})
