from pydantic import BaseModel, Field, computed_field
from typing import Optional, Literal
from datetime import date, datetime, time
from decimal import Decimal
from typing import List

import uuid
from app.schemas.visit_payment import VisitPaymentResponse

VisitStatus = Literal["scheduled", "waiting", "in_progress", "completed", "cancelled"]


class VisitBase(BaseModel):
    patient_id: uuid.UUID
    visit_date: date
    visit_time: Optional[time] = None
    chief_complaint: str
    symptoms: Optional[str] = None
    physical_exam: Optional[str] = None
    treatment: Optional[str] = None
    doctor_notes: Optional[str] = None
    cost: Decimal = Field(default=Decimal("0.00"), ge=0)
    queue_status: VisitStatus = "scheduled"


class VisitCreate(VisitBase):
    visit_time: time
    initial_payment: Decimal = Field(default=Decimal("0.00"), ge=0)


class VisitUpdate(BaseModel):
    chief_complaint: Optional[str] = None
    symptoms: Optional[str] = None
    physical_exam: Optional[str] = None
    treatment: Optional[str] = None
    doctor_notes: Optional[str] = None
    cost: Optional[Decimal] = Field(default=None, ge=0)
    visit_date: Optional[date] = None
    visit_time: Optional[time] = None
    queue_status: Optional[VisitStatus] = None

class PatientMiniResponse(BaseModel):
    first_name: str
    last_name: str
    code: str

    class Config:
        from_attributes = True


class VisitResponse(VisitBase):
    id: uuid.UUID
    tenant_id: uuid.UUID
    created_by: Optional[uuid.UUID]
    created_at: datetime
    patient: Optional[PatientMiniResponse] = None  # Include patient details
    payments: List[VisitPaymentResponse] = []

    @computed_field
    @property
    def paid_amount(self) -> Decimal:
        return sum((payment.amount for payment in self.payments), Decimal("0.00"))

    @computed_field
    @property
    def balance_due(self) -> Decimal:
        return max(Decimal("0.00"), self.cost - self.paid_amount)

    @computed_field
    @property
    def payment_status(self) -> str:
        if self.paid_amount <= 0:
            return "unpaid"
        if self.paid_amount < self.cost:
            return "partial"
        return "paid"

    model_config = {"from_attributes": True}


class VisitBulkDelete(BaseModel):
    visit_ids: List[uuid.UUID]
