from datetime import date
from typing import Annotated

from fastapi import APIRouter, Query

from app.config import get_settings
from app.errors import NotFoundError
from app.schemas.common import Subject
from app.schemas.package import Question
from app.services import warmup

router = APIRouter(tags=["warmup"])


@router.get("/warmup", response_model=list[Question])
def read_warmup(
    class_id: Annotated[str, Query()],
    subject: Annotated[Subject, Query()],
    on_date: Annotated[date, Query(alias="date")],
) -> list[Question]:
    if not get_settings().FEATURE_WARMUP:
        raise NotFoundError("Derse dönüş ısınması özelliği kapalı.")
    return warmup.get_warmup_questions(class_id, subject, on_date)
