from pydantic import BaseModel
from typing import Optional
from datetime import datetime
import uuid


class RadiologyBase(BaseModel):
    patient_id: uuid.UUID
    imaging_type: str
    body_part: str
    findings: Optional[str] = None
    image_url: Optional[str] = None


class RadiologyCreate(RadiologyBase):
    pass


class RadiologyResponse(RadiologyBase):
    id: uuid.UUID
    tenant_id: uuid.UUID
    created_at: datetime

    class Config:
        from_attributes = True
