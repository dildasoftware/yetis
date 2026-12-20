from datetime import date

from app import seed
from app.config import get_settings
from app.errors import ValidationFailedError
from app.schemas.common import Subject
from app.schemas.curriculum import ContentLink
from app.schemas.school import WeeklyPlan

MAX_CONTENT_LINKS = 2

# Simülasyon çocuğu en çok içine çeker; MEBİ ve EBA resmî kaynak olduğu için videodan önce gelir.
KIND_PRIORITY = {
    "simulation_embed": 0,
    "mebi_link": 1,
    "eba_link": 2,
    "video_embed": 3,
    "video_link": 3,
}


def weekly_plan(grade: int, subject: Subject, on_date: str) -> WeeklyPlan | None:
    try:
        iso = date.fromisoformat(on_date).isocalendar()
    except ValueError as exc:
        raise ValidationFailedError("Geçerli bir ders tarihi girin.") from exc
    week = f"{iso.year}-W{iso.week:02d}"
    for plan in seed.load_weekly_plan():
        if plan.grade == grade and plan.subject == subject and plan.week == week:
            return plan
    return None


def weekly_topic(grade: int, subject: Subject, on_date: str) -> str:
    plan = weekly_plan(grade, subject, on_date)
    return plan.topic if plan else ""


def _is_verified(link: ContentLink) -> bool:
    return bool(link.verified_by) and bool(link.verified_on)


def content_links(outcome_id: str) -> list[ContentLink]:
    """Kazanım için doğrulanmış en fazla iki katalog kaydı; F13 bayrağı kapalıysa boş liste."""
    if not get_settings().FEATURE_CONTENT_LINKS:
        return []
    matches = [
        link
        for link in seed.load_catalog()
        if outcome_id in link.outcome_ids and _is_verified(link)
    ]
    matches.sort(key=lambda link: KIND_PRIORITY.get(link.kind, len(KIND_PRIORITY)))
    return matches[:MAX_CONTENT_LINKS]
