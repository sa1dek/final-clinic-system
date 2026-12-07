import uuid
from datetime import datetime
from typing import Optional, Dict, Any
from sqlalchemy import String, Boolean, DateTime, func
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import Mapped, mapped_column
from app.database.base import Base


class Tenant(Base):
    """
    Tenant Model representing a clinic (Multi-Tenancy Root).
    This table does NOT have a tenant_id column, as it is the root.
    """

    __tablename__ = "tenants"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    subdomain: Mapped[str] = mapped_column(
        String(100), unique=True, index=True, nullable=False
    )
    specialty: Mapped[str] = mapped_column(
        String(100), nullable=False
    )  # e.g., 'dental', 'orthopedic', 'pediatric'
    plan: Mapped[str] = mapped_column(
        String(50), default="trial", nullable=False
    )  # e.g., 'trial', 'basic', 'pro', 'enterprise'
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    expires_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # JSONB for dynamic settings like currency, clinic_phone, etc.
    settings: Mapped[Dict[str, Any]] = mapped_column(
        JSONB, default=dict, nullable=False
    )

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
