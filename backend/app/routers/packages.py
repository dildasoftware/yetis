from typing import Annotated

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, ConfigDict, Field

from app.ai import AIProvider, get_provider
from app.schemas.api import ApproveRequest, GenerateRequest, RejectRequest
from app.schemas.package import QUESTION_COUNT, Package, Question
from app.services import packages

router = APIRouter(prefix="/packages", tags=["packages"])


def require_live_pin() -> None:
    """Canlı adres PIN koruması yer tutucusu; T-40 içinde doldurulur."""
    return None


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
    _: Annotated[None, Depends(require_live_pin)],
    provider: Annotated[AIProvider, Depends(get_ai_provider)],
    regenerate: Annotated[bool, Query()] = False,
) -> Package:
    return await packages.generate_for_slot(
        body.slot_id,
        body.date,
        regenerate=regenerate,
        provider=provider,
    )


@router.get("/{package_id}", response_model=Package)
def read_package(package_id: str) -> Package:
    return packages.get(package_id)


@router.put("/{package_id}", response_model=Package)
async def update_package(
    package_id: str,
    body: PackageUpdateRequest,
    _: Annotated[None, Depends(require_live_pin)],
    provider: Annotated[AIProvider, Depends(get_ai_provider)],
) -> Package:
    return await packages.update(
        package_id,
        body.summary,
        body.questions,
        provider=provider,
    )


@router.post("/{package_id}/approve", response_model=Package)
def approve_package(package_id: str, body: ApproveRequest) -> Package:
    return packages.approve(package_id, body.acknowledged_warnings)


@router.post("/{package_id}/reject", response_model=Package)
def reject_package(package_id: str, body: RejectRequest) -> Package:
    return packages.reject(package_id, body.reason)
