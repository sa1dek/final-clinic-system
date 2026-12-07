from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import require_permission
from app.database.session import get_db
from app.models.audit_log import AuditLog
from app.models.user import User
from app.schemas.audit_log import AuditLogResponse

router = APIRouter()


@router.get("/", response_model=list[AuditLogResponse])
async def get_audit_logs(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("view_audit_logs")),
):
    result = await db.execute(
        select(AuditLog)
        .options(selectinload(AuditLog.user))
        .where(AuditLog.tenant_id == current_user.tenant_id)
        .order_by(AuditLog.created_at.desc())
        .limit(200)
    )
    return [
        AuditLogResponse(
            id=str(log.id),
            userName=log.user.full_name if log.user else "System",
            action=log.action,
            entity=log.entity,
            entityId=log.entity_id or "",
            timestamp=log.created_at,
            ipAddress=log.ip_address,
        )
        for log in result.scalars().all()
    ]
