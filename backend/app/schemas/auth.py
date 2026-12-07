from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional
import uuid


# --- Signup Schemas ---
class TenantCreate(BaseModel):
    name: str
    subdomain: str
    specialty: str


class OwnerCreate(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8)
    full_name: str


class SignupRequest(BaseModel):
    tenant: TenantCreate
    owner: OwnerCreate


# --- Login Schemas ---
class Token(BaseModel):
    access_token: str
    token_type: str


# --- User Response ---
class RoleResponse(BaseModel):
    id: uuid.UUID
    name: str
    permissions: List[str]

    class Config:
        from_attributes = True


class UserResponse(BaseModel):
    id: uuid.UUID
    email: EmailStr
    full_name: str
    avatar_url: Optional[str] = None 
    is_active: bool
    is_super_admin: bool
    tenant_id: Optional[uuid.UUID]
    role: Optional[RoleResponse]

    class Config:
        from_attributes = True
