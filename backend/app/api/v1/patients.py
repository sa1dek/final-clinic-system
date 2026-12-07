from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import List, Optional
import uuid

from app.database.session import get_db
from app.models.patient import Patient
from app.models.user import User
from app.schemas.patient import PatientCreate, PatientUpdate, PatientResponse, normalize_phone
from app.api.deps import get_current_user, require_permission

router = APIRouter()


async def ensure_phone_available(
    db: AsyncSession, tenant_id: uuid.UUID, phone: Optional[str], exclude_id: Optional[uuid.UUID] = None
) -> None:
    if not phone:
        return
    result = await db.execute(
        select(Patient.id, Patient.phone).where(
            Patient.tenant_id == tenant_id, Patient.phone.is_not(None)
        )
    )
    for patient_id, existing_phone in result.all():
        if patient_id == exclude_id:
            continue
        try:
            duplicate = normalize_phone(existing_phone) == phone
        except (TypeError, ValueError):
            duplicate = False
        if duplicate:
            raise HTTPException(status_code=409, detail="A patient with this phone number already exists")


@router.get("/", response_model=List[PatientResponse])
async def get_patients(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("view_patients")),
):
    """Get all patients for the current tenant."""
    result = await db.execute(
        select(Patient)
        .where(Patient.tenant_id == current_user.tenant_id)
        .order_by(Patient.created_at.desc())
    )
    return result.scalars().all()

@router.get("/{patient_id}", response_model=PatientResponse)
async def get_patient(
    patient_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("view_patients"))
):
    result = await db.execute(
        select(Patient).where(Patient.id == patient_id, Patient.tenant_id == current_user.tenant_id)
    )
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.post("/", response_model=PatientResponse, status_code=status.HTTP_201_CREATED)
async def create_patient(
    payload: PatientCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_patients")),
):
    """Create a new patient and auto-generate a sequential code."""
    await ensure_phone_available(db, current_user.tenant_id, payload.phone)
    # Count existing patients to generate the next code (e.g., PAT-1001)
    count_result = await db.execute(
        select(func.count())
        .select_from(Patient)
        .where(Patient.tenant_id == current_user.tenant_id)
    )
    count = count_result.scalar() or 0
    new_code = f"PAT-{1001 + count}"

    new_patient = Patient(
        **payload.model_dump(), tenant_id=current_user.tenant_id, code=new_code
    )
    db.add(new_patient)
    await db.commit()
    await db.refresh(new_patient)
    return new_patient


@router.patch("/{patient_id}", response_model=PatientResponse)
async def update_patient(
    patient_id: uuid.UUID,
    payload: PatientUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_patients")),
):
    result = await db.execute(
        select(Patient).where(Patient.id == patient_id, Patient.tenant_id == current_user.tenant_id)
    )
    patient = result.scalar_one_or_none()
    if patient is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    update_data = payload.model_dump(exclude_unset=True)
    if "phone" in update_data:
        await ensure_phone_available(db, current_user.tenant_id, update_data["phone"], patient.id)
    for field, value in update_data.items():
        setattr(patient, field, value)
    await db.commit()
    await db.refresh(patient)
    return patient


@router.delete("/{patient_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_patient(
    patient_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_patients")),
):
    """Delete a patient."""
    result = await db.execute(
        select(Patient).where(
            Patient.id == patient_id, Patient.tenant_id == current_user.tenant_id
        )
    )
    patient = result.scalar_one_or_none()

    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    await db.delete(patient)
    await db.commit()
    return None
