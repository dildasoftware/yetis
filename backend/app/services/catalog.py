from datetime import date

from app import seed
from app.config import get_settings
from app.schemas.common import Subject
from app.schemas.curriculum import ContentLink

MAX_CONTENT_LINKS = 2

# Simülasyon çocuğu en çok içine çeker; MEBİ ve EBA resmî kaynak olduğu için videodan önce gelir.
KIND_PRIORITY = {
    "simulation_embed": 0,
    "mebi_link": 1,
    "eba_link": 2,
    "video_embed": 3,
    "video_link": 3,
}


def weekly_topic(grade: int, subject: Subject, on_date: str) -> str:
    """Paketin tarihinin haftasındaki konu; o hafta plan yoksa aynı ders için ilk plan."""
    iso = date.fromisoformat(on_date).isocalendar()
    week = f"{iso.year}-W{iso.week:02d}"
    plans = [p for p in seed.load_weekly_plan() if p.grade == grade and p.subject == subject]
    for plan in plans:
        if plan.week == week:
            return plan.topic
    return plans[0].topic if plans else ""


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
