from datetime import date
from decimal import Decimal
import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import require_permission
from app.database.session import get_db
from app.models.patient import Patient
from app.models.user import User
from app.models.visit import Visit
from app.models.visit_payment import VisitPayment
from app.schemas.visit import VisitCreate, VisitUpdate, VisitResponse, VisitBulkDelete
from app.schemas.visit_payment import VisitPaymentCreate

router = APIRouter()


def visit_response_query():
    return select(Visit).options(selectinload(Visit.patient), selectinload(Visit.payments))


async def load_visit(db: AsyncSession, visit_id: uuid.UUID, tenant_id: uuid.UUID) -> Visit:
    result = await db.execute(
        visit_response_query().where(Visit.id == visit_id, Visit.tenant_id == tenant_id)
    )
    visit = result.scalar_one_or_none()
    if visit is None:
        raise HTTPException(status_code=404, detail="Visit not found")
    return visit


@router.get("/", response_model=List[VisitResponse])
async def get_visits(
    patient_id: Optional[uuid.UUID] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("view_visits")),
):
    query = visit_response_query().where(Visit.tenant_id == current_user.tenant_id)
    if patient_id:
        query = query.where(Visit.patient_id == patient_id)
    result = await db.execute(query.order_by(Visit.visit_date.desc(), Visit.visit_time.desc().nullslast()))
    return result.scalars().all()


@router.post("/", response_model=VisitResponse, status_code=status.HTTP_201_CREATED)
async def create_visit(
    payload: VisitCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_visits")),
):
    patient_check = await db.execute(
        select(Patient.id).where(
            Patient.id == payload.patient_id,
            Patient.tenant_id == current_user.tenant_id,
        )
    )
    if patient_check.scalar_one_or_none() is None:
        raise HTTPException(status_code=404, detail="Patient not found in this clinic")

    visit_data = payload.model_dump(exclude={"initial_payment"})
    initial_payment = payload.initial_payment
    if initial_payment > payload.cost:
        raise HTTPException(status_code=422, detail="Payment cannot exceed visit cost")

    new_visit = Visit(
        **visit_data,
        tenant_id=current_user.tenant_id,
        created_by=current_user.id,
    )
    db.add(new_visit)
    await db.flush()
    if initial_payment > 0:
        db.add(VisitPayment(
            tenant_id=current_user.tenant_id,
            visit_id=new_visit.id,
            created_by=current_user.id,
            amount=initial_payment,
            payment_date=date.today(),
        ))
    await db.commit()
    return await load_visit(db, new_visit.id, current_user.tenant_id)


@router.patch("/{visit_id}", response_model=VisitResponse)
async def update_visit(
    visit_id: uuid.UUID,
    payload: VisitUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_visits")),
):
    visit = await load_visit(db, visit_id, current_user.tenant_id)
    changes = payload.model_dump(exclude_unset=True)
    new_cost = changes.get("cost", visit.cost)
    paid_amount = sum((payment.amount for payment in visit.payments), Decimal("0.00"))
    if new_cost < paid_amount:
        raise HTTPException(status_code=422, detail="Visit cost cannot be less than payments already received")
    for key, value in changes.items():
        setattr(visit, key, value)
    await db.commit()
    return await load_visit(db, visit.id, current_user.tenant_id)


@router.post("/{visit_id}/payments", response_model=VisitResponse, status_code=status.HTTP_201_CREATED)
async def add_visit_payment(
    visit_id: uuid.UUID,
    payload: VisitPaymentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_visits")),
):
    visit = await load_visit(db, visit_id, current_user.tenant_id)
    paid_amount = sum((payment.amount for payment in visit.payments), Decimal("0.00"))
    if payload.amount > visit.cost - paid_amount:
        raise HTTPException(status_code=422, detail="Payment exceeds the remaining visit balance")
    db.add(VisitPayment(
        tenant_id=current_user.tenant_id,
        visit_id=visit.id,
        created_by=current_user.id,
        amount=payload.amount,
        payment_date=payload.payment_date,
    ))
    await db.commit()
    return await load_visit(db, visit.id, current_user.tenant_id)


@router.post("/bulk-delete", status_code=status.HTTP_204_NO_CONTENT)
async def bulk_delete_visits(
    payload: VisitBulkDelete,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_visits")),
):
    if payload.visit_ids:
        await db.execute(delete(Visit).where(
            Visit.id.in_(payload.visit_ids), Visit.tenant_id == current_user.tenant_id
        ))
        await db.commit()
    return None


@router.delete("/{visit_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_visit(
    visit_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_visits")),
):
    visit = await load_visit(db, visit_id, current_user.tenant_id)
    await db.delete(visit)
    await db.commit()
    return None
