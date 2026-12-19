from typing import Literal

from pydantic import BaseModel

from app.schemas.common import Subject


class Outcome(BaseModel):
    """Kazanım; metin Maarif programından aynen alınır (belge 8.3)."""

    id: str  # MEB kodu, ör. "MAT.6.1.2"
    grade: int
    subject: Subject
    theme: str
    order: int
    text: str
    components: list[str]
    keywords: list[str]
    prerequisite_ids: list[str]
    source_url: str
    source_page: int | None = None
    verified_by: str | None = None
    verified_on: str | None = None
    is_demo: bool = False


class ContentLink(BaseModel):
    """Elle doğrulanmış içerik kaydı; yapay zekâ üretmez (belge 11)."""

    id: str
    outcome_ids: list[str]
    kind: Literal["eba_link", "mebi_link", "video_embed", "video_link", "simulation_embed"]
    provider: str
    title: str
    url: str
    embed_url: str | None = None
    locale: str | None = None
    requires_login: bool = False
    needs_internet: bool = True
    attribution: str | None = None
    verified_by: str | None = None
    verified_on: str | None = None
    notes: str | None = None  # belge 11.4 örneğinde var; sözleşme 8.1'de açıkça yazılmamış
