from datetime import date
from typing import Annotated

from fastapi import APIRouter, Query, Request
from pydantic import BaseModel, ConfigDict

from app.config import get_settings
from app.errors import NotFoundError
from app.schemas.api import ClassResponse, MissedResponse
from app.schemas.school import Attendance
from app.services import attendance

router = APIRouter(tags=["attendance"])


class ManualAttendanceRequest(BaseModel):
    """F27 manuel yoklama; devamsızlık nedeni alanı bilerek yasaklanır."""

    model_config = ConfigDict(extra="forbid")

    date: date
    slot_id: str
    absent_student_ids: list[str]


class AbsenceRangeRequest(BaseModel):
    """F27 uzun devamsızlık tarih aralığı; devamsızlık nedeni alanı bilerek yasaklanır."""

    model_config = ConfigDict(extra="forbid")

    student_id: str
    from_date: date
    to_date: date


def _require_manual_attendance_enabled() -> None:
    if not get_settings().FEATURE_MANUAL_ATTENDANCE:
        raise NotFoundError("Yoklama girişi özelliği kapalı.")


@router.get("/classes/{class_id}", response_model=ClassResponse)
def read_class(class_id: str, request: Request) -> ClassResponse:
    school = attendance.get_class(class_id)
    identity = request.state.identity
    if identity.role == "student":
        school = school.model_copy(
            update={"students": [s for s in school.students if s.id == identity.student_id]}
        )
    return school


@router.get("/missed", response_model=MissedResponse)
def read_missed(
    request: Request,
    class_id: Annotated[str, Query()],
    on_date: Annotated[date, Query(alias="date")],
) -> MissedResponse:
    result = attendance.get_missed(class_id, on_date)
    identity = request.state.identity
    if identity.role == "student":
        own = []
        for slot in result.slots:
            absent = [s for s in slot.absent_students if s.id == identity.student_id]
            if absent:
                own.append(slot.model_copy(update={"absent_students": absent, "note": None}))
        result = result.model_copy(update={"slots": own})
    return result


@router.post("/attendance", response_model=Attendance)
def create_manual_attendance(body: ManualAttendanceRequest) -> Attendance:
    _require_manual_attendance_enabled()
    return attendance.record_absence(
        body.date.isoformat(),
        body.slot_id,
        body.absent_student_ids,
    )


@router.post("/attendance/range", response_model=list[Attendance])
def create_absence_range(body: AbsenceRangeRequest) -> list[Attendance]:
    _require_manual_attendance_enabled()
    return attendance.expand_range(body.student_id, body.from_date, body.to_date)
