from datetime import date

from app.db import init_db
from app.services import guidance, progress
from tests.test_progress import save_contract_package

ELIF = "S6A-04"


class FakeSource:
    """Elif'in yoklamasını verilen günlerle kurar; seed verisinden bağımsızdır."""

    def __init__(self, absent_dates: list[str], slot_id: str = "MON-2-6A") -> None:
        self.absent_dates = set(absent_dates)
        self.slot_id = slot_id

    def absent_ids_for_slot(self, slot_id: str, on_date: str) -> list[str]:
        if slot_id == self.slot_id and on_date in self.absent_dates:
            return [ELIF]
        return []

    def absent_dates_for_student(self, student_id: str) -> set[str]:
        return self.absent_dates if student_id == ELIF else set()


FOUR_DAYS = ["2026-12-09", "2026-12-10", "2026-12-11", "2026-12-14"]
FIVE_DAYS = ["2026-12-08", *FOUR_DAYS]
MONDAY = date(2026, 12, 14)


def test_four_days_gets_package_and_no_alert():
    init_db()
    save_contract_package()
    source = FakeSource(FOUR_DAYS)
    assert guidance.guidance_alerts("6A", MONDAY, source=source) == []
    cards = progress.student_packages(ELIF, source=source)
    assert [card.package_id for card in cards] == ["PKG-2026-12-14-MON-2-6A"]


def test_five_days_gets_alert_instead_of_package():
    init_db()
    save_contract_package()
    source = FakeSource(FIVE_DAYS)
    alerts = guidance.guidance_alerts("6A", MONDAY, source=source)
    assert [(a.student_id, a.absent_days, a.threshold) for a in alerts] == [(ELIF, 5, 5)]
    assert progress.student_packages(ELIF, source=source) == []


def test_weekend_does_not_break_streak():
    assert guidance.is_over_threshold(ELIF, MONDAY, source=FakeSource(FIVE_DAYS))


def test_threshold_is_configurable(monkeypatch):
    from app.config import get_settings

    monkeypatch.setenv("GUIDANCE_THRESHOLD_DAYS", "4")
    get_settings.cache_clear()
    alerts = guidance.guidance_alerts("6A", MONDAY, source=FakeSource(FOUR_DAYS))
    assert [a.threshold for a in alerts] == [4]


def test_seed_demo_elif_has_alert():
    init_db()
    alerts = guidance.guidance_alerts("6A", MONDAY)
    assert [a.student_id for a in alerts] == [ELIF]
