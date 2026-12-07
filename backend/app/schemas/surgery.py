from pydantic import BaseModel, Field
from typing import Optional, List, Literal
from datetime import date as Date, datetime
from decimal import Decimal
import uuid


class SurgeryBase(BaseModel):
    patient_id: uuid.UUID
    surgery_type: str
    surgery_date: Date
    hospital: Optional[str] = None
    surgeon: Optional[str] = None
    notes: Optional[str] = None
    cost: Decimal = Field(gt=0)
    paid_amount: Decimal = Field(default=Decimal("0.00"), ge=0)
    status: Literal["scheduled", "completed", "post_op"] = "scheduled"


class SurgeryCreate(SurgeryBase):
    pass


class PaymentCreate(BaseModel):
    amount: Decimal = Field(gt=0)
    notes: Optional[str] = None


class PatientMiniResponse(BaseModel):
    first_name: str
    last_name: str
    code: str

    class Config:
        from_attributes = True


class SurgeryResponse(SurgeryBase):
    id: uuid.UUID
    tenant_id: uuid.UUID
    created_at: datetime
    patient: Optional[PatientMiniResponse] = None

    class Config:
        from_attributes = True


class SurgeryBulkDelete(BaseModel):
    surgery_ids: List[uuid.UUID]
