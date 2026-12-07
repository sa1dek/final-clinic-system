from pydantic import BaseModel, Field, field_validator
from typing import Optional, Dict, Any
import uuid


class TenantSettingsUpdate(BaseModel):
    name: Optional[str] = None
    owner_name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    settings: Optional[Dict[str, Any]] = None

    @field_validator("owner_name")
    @classmethod
    def strip_owner_name(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        normalized = value.strip()
        if not normalized:
            raise ValueError("Account holder name cannot be empty")
        return normalized


class TenantResponse(BaseModel):
    id: uuid.UUID
    name: str
    subdomain: str
    specialty: str
    plan: str
    settings: Dict[str, Any]

    class Config:
        from_attributes = True
