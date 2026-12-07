from typing import Optional
import uuid
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, text
from sqlalchemy.orm import selectinload

from app.database.session import get_db
from app.core.security import decode_access_token
from app.models.user import User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")


async def get_current_user(
    token: str = Depends(oauth2_scheme), db: AsyncSession = Depends(get_db)
) -> User:
    """
    Validates the JWT token, sets the PostgreSQL RLS context, and returns the User.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    payload = decode_access_token(token)
    if not payload:
        raise credentials_exception

    user_id: str = payload.get("sub")
    tenant_id: Optional[str] = payload.get("tenant_id")

    if user_id is None:
        raise credentials_exception

    # Set PostgreSQL Row-Level Security (RLS) context for this transaction
    if tenant_id:
        await db.execute(
            text("SELECT set_config('app.current_tenant', :tenant_id, true)"),
            {"tenant_id": tenant_id},
        )

    # Fetch user with their role eagerly loaded
    result = await db.execute(
        select(User).options(selectinload(User.role)).where(User.id == user_id)
    )
    user = result.scalar_one_or_none()

    if user is None or not user.is_active:
        raise credentials_exception

    return user


def require_permission(required_permission: str):
    """
    Dependency factory to check Dynamic RBAC permissions.
    If the user is a Super Admin, bypass checks.
    If the role has '*' (all permissions), bypass checks.
    """

    async def permission_checker(
        current_user: User = Depends(get_current_user),
    ) -> User:
        # Super Admin has absolute access
        if current_user.is_super_admin:
            return current_user

        if not current_user.role or not current_user.role.permissions:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions"
            )

        permissions = current_user.role.permissions

        # '*' means all permissions (e.g., Clinic Owner)
        if "*" in permissions or required_permission in permissions:
            return current_user

        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Permission denied: Requires '{required_permission}'",
        )

    return permission_checker
