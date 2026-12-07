import uuid
from datetime import datetime, date, time
from typing import Optional
from decimal import Decimal
from sqlalchemy import String, Date, Time, Text, DateTime, Numeric, ForeignKey, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.base import Base


class Visit(Base):
    """
    Visit Model representing a patient's clinic visit/examination.
    Scoped by tenant_id.
    """

    __tablename__ = "visits"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    tenant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("tenants.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    patient_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("patients.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    # The user (doctor/staff) who created the visit
    created_by: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    visit_date: Mapped[date] = mapped_column(
        Date, nullable=False, default=func.current_date()
    )
    visit_time: Mapped[Optional[time]] = mapped_column(Time, nullable=True)
    chief_complaint: Mapped[str] = mapped_column(Text, nullable=False)
    symptoms: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    physical_exam: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    treatment: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    doctor_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Use Numeric for exact financial values (10 digits total, 2 decimal places)
    cost: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=0.00, nullable=False)

    # Queue management (e.g., 'waiting', 'in_progress', 'completed')
    queue_status: Mapped[str] = mapped_column(
        String(50), default="scheduled", nullable=False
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

    # Relationships
    tenant = relationship("Tenant", backref="visits")
    patient = relationship("Patient", backref="visits")
    creator = relationship("User", backref="created_visits")
    payments = relationship("VisitPayment", back_populates="visit", cascade="all, delete-orphan", order_by="VisitPayment.payment_date")
