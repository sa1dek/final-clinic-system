from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database.session import get_db
from app.models.tenant import Tenant
from app.models.user import User
from app.schemas.tenant import TenantResponse, TenantSettingsUpdate
from app.api.deps import require_permission

router = APIRouter()


@router.get("/profile", response_model=TenantResponse)
async def get_tenant_profile(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_settings")),
):
    """Get current tenant details."""
    result = await db.execute(select(Tenant).where(Tenant.id == current_user.tenant_id))
    tenant = result.scalar_one_or_none()
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant


@router.patch("/profile", response_model=TenantResponse)
async def update_tenant_profile(
    payload: TenantSettingsUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_settings")),
):
    """Update tenant name and dynamic settings (JSONB)."""
    result = await db.execute(select(Tenant).where(Tenant.id == current_user.tenant_id))
    tenant = result.scalar_one_or_none()

    if tenant is None:
        raise HTTPException(status_code=404, detail="Tenant not found")

    if payload.name is not None:
        tenant.name = payload.name

    if payload.owner_name is not None:
        current_user.full_name = payload.owner_name

    if payload.settings is not None:
        # Merge new settings with existing ones
        current_settings = tenant.settings or {}
        current_settings.update(payload.settings)
        tenant.settings = current_settings

    await db.commit()
    await db.refresh(tenant)
    return tenant
