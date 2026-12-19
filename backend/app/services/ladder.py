from dataclasses import dataclass
from datetime import date, timedelta

from app.config import Settings
from app.schemas.common import ProgressState
from app.schemas.progress import LadderItem

WEEKEND_WEEKDAY_START = 5


@dataclass(frozen=True)
class LadderRow:
    """Merdiven kuralının ihtiyaç duyduğu veritabanından bağımsız satır görünümü."""

    student_id: str
    package_id: str
    state: ProgressState
    approved_on: date | None = None
    beyond_return_plan: bool = False


def business_days_between(start: date, end: date) -> int:
    """`start` sonrasından `end` dâhil hafta içi (Pzt–Cum) gün sayısı."""
    if end <= start:
        return 0
    days = 0
    cursor = start + timedelta(days=1)
    while cursor <= end:
        if cursor.weekday() < WEEKEND_WEEKDAY_START:
            days += 1
        cursor += timedelta(days=1)
    return days


def _classify_row(
    row: LadderRow,
    absent_days: dict[str, int],
    today: date,
    cfg: Settings,
) -> LadderItem | None:
    if row.state == "done":
        return None
    if absent_days.get(row.student_id, 0) >= cfg.GUIDANCE_THRESHOLD_DAYS:
        return LadderItem(
            student_id=row.student_id,
            package_id=row.package_id,
            level=3,
            reason="threshold",
        )
    if row.state == "stuck":
        return LadderItem(
            student_id=row.student_id,
            package_id=row.package_id,
            level=2,
            reason="stuck",
        )
    if (
        row.state == "not_started"
        and row.approved_on is not None
        and business_days_between(row.approved_on, today) >= cfg.LADDER_NOT_STARTED_DAYS
    ):
        return LadderItem(
            student_id=row.student_id,
            package_id=row.package_id,
            level=2,
            reason="not_started_2_days",
        )
    if row.beyond_return_plan:
        return LadderItem(
            student_id=row.student_id,
            package_id=row.package_id,
            level=2,
            reason="beyond_return_plan",
        )
    return None


def compute_ladder(
    progress_rows: list[LadderRow],
    absent_days: dict[str, int],
    today: date,
    cfg: Settings,
) -> list[LadderItem]:
    """Tamamlanmamış paketler için telafi merdiveni basamağını kuralla belirler (F28)."""
    items: list[LadderItem] = []
    for row in progress_rows:
        item = _classify_row(row, absent_days, today, cfg)
        if item is not None:
            items.append(item)
    return items
