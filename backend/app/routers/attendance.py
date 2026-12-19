from datetime import date
from typing import Annotated

from fastapi import APIRouter, Query

from app.schemas.api import ClassResponse, MissedResponse
from app.services import attendance

router = APIRouter(tags=["attendance"])


@router.get("/classes/{class_id}", response_model=ClassResponse)
def read_class(class_id: str) -> ClassResponse:
    return attendance.get_class(class_id)


@router.get("/missed", response_model=MissedResponse)
def read_missed(
    class_id: Annotated[str, Query()],
    on_date: Annotated[date, Query(alias="date")],
) -> MissedResponse:
    return attendance.get_missed(class_id, on_date)
