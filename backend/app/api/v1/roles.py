from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List
import uuid

from app.database.session import get_db
from app.models.role import Role
from app.models.user import User
from app.schemas.role import RoleCreate, RoleResponse, RoleUpdate
from app.api.deps import require_permission

router = APIRouter()


@router.get("/", response_model=List[RoleResponse])
async def get_roles(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_roles")),
):
    """Get all roles for the current tenant."""
    result = await db.execute(
        select(Role).where(Role.tenant_id == current_user.tenant_id)
    )
    return result.scalars().all()


@router.post("/", response_model=RoleResponse, status_code=status.HTTP_201_CREATED)
async def create_role(
    payload: RoleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_roles")),
):
    """Create a new custom role."""
    new_role = Role(
        **payload.model_dump(), tenant_id=current_user.tenant_id, is_system=False
    )
    db.add(new_role)
    await db.commit()
    await db.refresh(new_role)
    return new_role


@router.patch("/{role_id}", response_model=RoleResponse)
async def update_role(
    role_id: uuid.UUID,
    payload: RoleUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_roles")),
):
    result = await db.execute(
        select(Role).where(Role.id == role_id, Role.tenant_id == current_user.tenant_id)
    )
    role = result.scalar_one_or_none()
    if role is None:
        raise HTTPException(status_code=404, detail="Role not found")

    changes = payload.model_dump(exclude_unset=True)
    new_permissions = changes.get("permissions", role.permissions or [])
    currently_manages_roles = "*" in (role.permissions or []) or "manage_roles" in (role.permissions or [])
    will_manage_roles = "*" in (new_permissions or []) or "manage_roles" in (new_permissions or [])
    if currently_manages_roles and not will_manage_roles:
        all_roles_result = await db.execute(
            select(Role).where(Role.tenant_id == current_user.tenant_id)
        )
        other_managers = [
            other for other in all_roles_result.scalars().all()
            if other.id != role.id and ("*" in (other.permissions or []) or "manage_roles" in (other.permissions or []))
        ]
        if not other_managers:
            raise HTTPException(status_code=409, detail="The clinic must keep at least one role with manage_roles permission")

    for field, value in changes.items():
        setattr(role, field, value)
    await db.commit()
    await db.refresh(role)
    return role
