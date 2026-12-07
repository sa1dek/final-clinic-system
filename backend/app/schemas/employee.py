from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import date as Date, datetime
from decimal import Decimal
import uuid


class EmployeeBase(BaseModel):
    name: str
    job: str
    phone: Optional[str] = None
    address: Optional[str] = None
    salary: Decimal = Field(ge=0)
    payday: int = Field(ge=1, le=31)
    hire_date: Date
    status: str = "active"
    role_id: Optional[uuid.UUID] = None


class EmployeeCreate(EmployeeBase):
    pass


class EmployeeUpdate(BaseModel):
    name: Optional[str] = None
    job: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    salary: Optional[Decimal] = Field(default=None, ge=0)
    payday: Optional[int] = Field(default=None, ge=1, le=31)
    hire_date: Optional[Date] = None
    status: Optional[str] = None
    role_id: Optional[uuid.UUID] = None


class EmployeeResponse(EmployeeBase):
    id: uuid.UUID
    tenant_id: uuid.UUID
    created_at: datetime

    class Config:
        from_attributes = True


class EmployeeBulkDelete(BaseModel):
    employee_ids: List[uuid.UUID]
