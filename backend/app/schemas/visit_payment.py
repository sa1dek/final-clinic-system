from datetime import date, datetime
from decimal import Decimal
import uuid

from pydantic import BaseModel, Field


class VisitPaymentCreate(BaseModel):
    amount: Decimal = Field(gt=0)
    payment_date: date = Field(default_factory=date.today)


class VisitPaymentResponse(BaseModel):
    id: uuid.UUID
    amount: Decimal
    payment_date: date
    created_at: datetime

    model_config = {"from_attributes": True}
