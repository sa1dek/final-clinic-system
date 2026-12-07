from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from sqlalchemy.orm import selectinload
from typing import List
import uuid

from app.database.session import get_db
from app.models.surgery import Surgery
from app.models.surgery_payment import SurgeryPayment
from app.models.patient import Patient
from app.models.user import User
from app.schemas.surgery import (
    SurgeryCreate,
    SurgeryResponse,
    PaymentCreate,
    SurgeryBulkDelete,
)
from app.api.deps import require_permission
from typing import Optional, Literal

router = APIRouter()


@router.get("/", response_model=List[SurgeryResponse])
async def get_surgeries(
    patient_id: Optional[uuid.UUID] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("view_surgeries")),
):
    query = (
        select(Surgery)
        .options(selectinload(Surgery.patient))
        .where(Surgery.tenant_id == current_user.tenant_id)
    )
    if patient_id:
        query = query.where(Surgery.patient_id == patient_id)
    result = await db.execute(query.order_by(Surgery.surgery_date.desc()))
    return result.scalars().all()


@router.post("/", response_model=SurgeryResponse, status_code=status.HTTP_201_CREATED)
async def create_surgery(
    payload: SurgeryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_surgeries")),
):
    patient = await db.scalar(select(Patient).where(
        Patient.id == payload.patient_id, Patient.tenant_id == current_user.tenant_id
    ))
    if patient is None:
        raise HTTPException(status_code=404, detail="Patient not found in this clinic")
    if payload.paid_amount > payload.cost:
        raise HTTPException(status_code=422, detail="Paid amount cannot exceed total cost")
    new_surgery = Surgery(**payload.model_dump(), tenant_id=current_user.tenant_id)
    db.add(new_surgery)
    await db.commit()

    result = await db.execute(
        select(Surgery)
        .options(selectinload(Surgery.patient))
        .where(Surgery.id == new_surgery.id)
    )
    return result.scalar_one()


@router.post("/{surgery_id}/payments", response_model=SurgeryResponse)
async def add_payment(
    surgery_id: uuid.UUID,
    payload: PaymentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_surgeries")),
):
    result = await db.execute(
        select(Surgery).where(
            Surgery.id == surgery_id, Surgery.tenant_id == current_user.tenant_id
        )
    )
    surgery = result.scalar_one_or_none()
    if not surgery:
        raise HTTPException(404, "Surgery not found")

    if surgery.paid_amount + payload.amount > surgery.cost:
        raise HTTPException(status_code=422, detail="Payment exceeds the remaining balance")

    # Create payment record
    payment = SurgeryPayment(
        **payload.model_dump(), surgery_id=surgery.id, tenant_id=current_user.tenant_id
    )
    db.add(payment)

    # Update surgery paid amount
    surgery.paid_amount += payload.amount
    await db.commit()

    result = await db.execute(
        select(Surgery)
        .options(selectinload(Surgery.patient))
        .where(Surgery.id == surgery.id)
    )
    return result.scalar_one()


@router.patch("/{surgery_id}/status", response_model=SurgeryResponse)
async def update_status(
    surgery_id: uuid.UUID,
    status: Literal["scheduled", "completed", "post_op"] = Query(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_surgeries")),
):
    result = await db.execute(
        select(Surgery).where(
            Surgery.id == surgery_id, Surgery.tenant_id == current_user.tenant_id
        )
    )
    surgery = result.scalar_one_or_none()
    if not surgery:
        raise HTTPException(404, "Surgery not found")

    surgery.status = status
    await db.commit()

    result = await db.execute(
        select(Surgery)
        .options(selectinload(Surgery.patient))
        .where(Surgery.id == surgery.id)
    )
    return result.scalar_one()
