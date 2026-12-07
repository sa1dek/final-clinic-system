from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import date as Date, datetime  # Alias 'date' to 'Date'
from decimal import Decimal
import uuid
from pydantic import ConfigDict


class ExpenseBase(BaseModel):
    name: str
    category: str
    amount: Decimal = Field(gt=0)
    date: Date  # Use the alias here
    description: Optional[str] = None


class ExpenseCreate(ExpenseBase):
    employee_id: uuid.UUID


class ExpenseUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    amount: Optional[Decimal] = None
    date: Optional[Date] = None  # Use the alias here
    description: Optional[str] = None


class ExpenseResponse(ExpenseBase):
    id: uuid.UUID
    tenant_id: uuid.UUID
    created_at: datetime
    employee_id: Optional[uuid.UUID] = None
    employee_name: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class ExpenseBulkDelete(BaseModel):
    expense_ids: List[uuid.UUID]
