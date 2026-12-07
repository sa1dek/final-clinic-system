from pydantic import BaseModel
from typing import Optional, Dict, Any
from datetime import date, datetime
import uuid
import unicodedata
from pydantic import field_validator


def normalize_phone(value: str) -> str:
    digits = "".join(str(unicodedata.decimal(char)) for char in value if char.isdecimal())
    if not 7 <= len(digits) <= 15:
        raise ValueError("Phone number must contain 7 to 15 digits")
    return digits


class PatientBase(BaseModel):
    first_name: str
    last_name: str
    phone: Optional[str] = None
    dob: Optional[date] = None
    gender: Optional[str] = None
    blood_type: Optional[str] = None
    emergency_contact: Optional[str] = None
    notes: Optional[str] = None
    medical_history: Dict[str, Any] = {}


class PatientCreate(PatientBase):
    phone: str

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        return normalize_phone(value)


class PatientUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    dob: Optional[date] = None
    gender: Optional[str] = None
    blood_type: Optional[str] = None
    emergency_contact: Optional[str] = None
    notes: Optional[str] = None
    medical_history: Optional[Dict[str, Any]] = None

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: Optional[str]) -> Optional[str]:
        return normalize_phone(value) if value is not None else None


class PatientResponse(PatientBase):
    id: uuid.UUID
    tenant_id: uuid.UUID
    code: str
    created_at: datetime

    class Config:
        from_attributes = True
