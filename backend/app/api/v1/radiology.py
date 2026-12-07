import os
from fastapi import APIRouter, Depends, status, Form, File, UploadFile, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List, Optional
import uuid

from app.database.session import get_db
from app.models.radiology import Radiology
from app.models.patient import Patient
from app.models.user import User
from app.schemas.radiology import RadiologyCreate, RadiologyResponse
from app.api.deps import require_permission
from app.config.storage import build_upload_path, save_upload

router = APIRouter()
MAX_RADIOLOGY_IMAGE_SIZE = 4 * 1024 * 1024


@router.get("/", response_model=List[RadiologyResponse])
async def get_radiology(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("view_radiology")),
):
    result = await db.execute(
        select(Radiology)
        .where(Radiology.tenant_id == current_user.tenant_id)
        .order_by(Radiology.created_at.desc())
    )
    return result.scalars().all()


@router.get("/patient/{patient_id}", response_model=List[RadiologyResponse])
async def get_patient_radiology(
    patient_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("view_radiology")),
):
    patient = await db.scalar(select(Patient).where(
        Patient.id == patient_id, Patient.tenant_id == current_user.tenant_id
    ))
    if patient is None:
        raise HTTPException(status_code=404, detail="Patient not found in this clinic")

    result = await db.execute(
        select(Radiology)
        .where(
            Radiology.patient_id == patient_id,
            Radiology.tenant_id == current_user.tenant_id,
        )
        .order_by(Radiology.created_at.desc())
    )
    return result.scalars().all()


@router.post("/", response_model=RadiologyResponse, status_code=status.HTTP_201_CREATED)
async def create_radiology(
    patient_id: uuid.UUID = Form(...),
    imaging_type: str = Form(...),
    body_part: str = Form(...),
    findings: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_radiology")),
):
    patient = await db.scalar(
        select(Patient).where(
            Patient.id == patient_id,
            Patient.tenant_id == current_user.tenant_id,
        )
    )
    if patient is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient not found in this clinic",
        )

    image_url = None

    # Save file if provided
    if file:
        if not file.content_type or not file.content_type.startswith("image/"):
            raise HTTPException(status_code=400, detail="File must be an image")
        file_extension = os.path.splitext(file.filename or "image")[1].lower()
        if file_extension not in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
            raise HTTPException(status_code=400, detail="Unsupported image format")
        image_bytes = await file.read(MAX_RADIOLOGY_IMAGE_SIZE + 1)
        if len(image_bytes) > MAX_RADIOLOGY_IMAGE_SIZE:
            raise HTTPException(status_code=413, detail="Imaging image must be 4 MB or smaller")
        unique_filename = f"{uuid.uuid4()}{file_extension}"
        upload_path = build_upload_path(current_user.tenant_id, unique_filename)
        image_url = await save_upload(upload_path, image_bytes, file.content_type)

    new_record = Radiology(
        patient_id=patient_id,
        imaging_type=imaging_type,
        body_part=body_part,
        findings=findings,
        image_url=image_url,
        tenant_id=current_user.tenant_id,
    )
    db.add(new_record)
    await db.commit()
    await db.refresh(new_record)
    return new_record
