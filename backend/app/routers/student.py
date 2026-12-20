from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Request

from app.ai import AIProvider
from app.errors import AppError
from app.routers.packages import get_ai_provider
from app.schemas.curriculum import ContentLink
from app.schemas.progress import (
    ParentMessage,
    ProgressRequest,
    ProgressResponse,
    StudentPackageCard,
)
from app.security import require_live_pin, select_provider
from app.services import catalog, distribution, progress, return_plan
from app.services.family_receipt import acknowledged_at

router = APIRouter(tags=["student"])


@router.get("/students/{student_id}/return-plan", response_model=list[return_plan.PlanItem])
def read_return_plan(student_id: str, start: Annotated[date, Query(alias="from")], to: date):
    return return_plan.build(student_id, start, to)


@router.post("/students/{student_id}/return-plan/packages/{outcome_id}")
async def prepare_return_plan_package(
    student_id: str,
    outcome_id: str,
    start: Annotated[date, Query(alias="from")],
    to: date,
    allow_live: Annotated[bool, Depends(require_live_pin)],
    provider: Annotated[AIProvider, Depends(get_ai_provider)],
) -> dict[str, str]:
    package_id = await return_plan.prepare(
        student_id, start, to, outcome_id, select_provider(provider, allow_live=allow_live)
    )
    return {"package_id": package_id}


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


@router.get(
    "/packages/{package_id}/parent-message",
    response_model=ParentMessage,
    response_model_exclude_unset=True,
)
def read_parent_message(package_id: str, student_id: Annotated[str, Query()]) -> ParentMessage:
    message = distribution.parent_message(package_id, student_id)
    stamp = acknowledged_at(package_id, student_id)
    if stamp is not None:
        message.acknowledged_at = stamp
    return message


@router.post("/packages/{package_id}/parent-message/acknowledge")
def acknowledge_parent_message(package_id: str, request: Request) -> dict[str, int | None]:
    identity = request.state.identity
    if identity.role != "parent":
        raise AppError("FORBIDDEN", "Veli oturumu gerekir.", 403)
    return {"acknowledged_at": acknowledged_at(package_id, identity.student_id, record=True)}


@router.get("/content-links", response_model=list[ContentLink])
def read_content_links(outcome_id: Annotated[str, Query()]) -> list[ContentLink]:
    return catalog.content_links(outcome_id)
