from typing import Annotated

from fastapi import APIRouter, Query

from app.schemas.curriculum import ContentLink
from app.schemas.progress import (
    ParentMessage,
    ProgressRequest,
    ProgressResponse,
    StudentPackageCard,
)
from app.services import catalog, distribution, progress

router = APIRouter(tags=["student"])


@router.get(
    "/students/{student_id}/packages",
    response_model=list[StudentPackageCard],
    response_model_exclude_unset=True,
)
def read_student_packages(student_id: str) -> list[StudentPackageCard]:
    return progress.student_packages(student_id)


@router.post("/progress", response_model=ProgressResponse)
def post_progress(body: ProgressRequest) -> ProgressResponse:
    return progress.record_answer(body)


@router.get("/packages/{package_id}/parent-message", response_model=ParentMessage)
def read_parent_message(package_id: str, student_id: Annotated[str, Query()]) -> ParentMessage:
    return distribution.parent_message(package_id, student_id)


@router.get("/content-links", response_model=list[ContentLink])
def read_content_links(outcome_id: Annotated[str, Query()]) -> list[ContentLink]:
    return catalog.content_links(outcome_id)
