from typing import Annotated

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, ConfigDict, Field

from app.ai import AIProvider, get_provider
from app.schemas.api import ApproveRequest, GenerateRequest, RejectRequest
from app.schemas.package import QUESTION_COUNT, Package, Question
from app.security import require_live_pin, select_provider
from app.services import packages

router = APIRouter(prefix="/packages", tags=["packages"])


def get_ai_provider() -> AIProvider:
    return get_provider()


class PackageUpdateRequest(BaseModel):
    """Öğretmen düzeltmesi; frontend tam Package gönderse de yalnız summary ve questions alınır."""

    model_config = ConfigDict(extra="ignore")

    summary: str
    questions: list[Question] = Field(min_length=QUESTION_COUNT, max_length=QUESTION_COUNT)


@router.post("/generate", response_model=Package)
async def generate(
    body: GenerateRequest,
    allow_live: Annotated[bool, Depends(require_live_pin)],
    provider: Annotated[AIProvider, Depends(get_ai_provider)],
    regenerate: Annotated[bool, Query()] = False,
    return_package_id: str | None = None,
) -> Package:
    effective_provider = select_provider(provider, allow_live=allow_live)
    if return_package_id is not None:
        return await packages.regenerate_return_package(
            return_package_id, body.slot_id, body.date, effective_provider
        )
    return await packages.generate_for_slot(
        body.slot_id,
        body.date,
        regenerate=regenerate,
        provider=effective_provider,
    )


@router.get("/{package_id}", response_model=Package)
def read_package(package_id: str) -> Package:
    return packages.get(package_id)


@router.put("/{package_id}", response_model=Package)
async def update_package(
    package_id: str,
    body: PackageUpdateRequest,
    allow_live: Annotated[bool, Depends(require_live_pin)],
    provider: Annotated[AIProvider, Depends(get_ai_provider)],
) -> Package:
    effective_provider = select_provider(provider, allow_live=allow_live)
    return await packages.update(
        package_id,
        body.summary,
        body.questions,
        provider=effective_provider,
    )


@router.post("/{package_id}/approve", response_model=Package)
def approve_package(package_id: str, body: ApproveRequest) -> Package:
    return packages.approve(package_id, body.acknowledged_warnings)


@router.post("/{package_id}/reject", response_model=Package)
def reject_package(package_id: str, body: RejectRequest) -> Package:
    return packages.reject(package_id, body.reason)
