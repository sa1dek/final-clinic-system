from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from datetime import date
from decimal import Decimal

from app.models.patient import Patient
from typing import List
from app.database.session import get_db
from app.models.visit import Visit
from app.models.visit_payment import VisitPayment
from app.models.surgery import Surgery
from app.models.surgery_payment import SurgeryPayment
from app.models.expense import Expense
from app.models.user import User
from app.api.deps import require_permission
from app.schemas.report import ReportSummaryResponse, TransactionResponse

router = APIRouter()


@router.get("/summary", response_model=ReportSummaryResponse)
async def get_report_summary(
    start_date: date,
    end_date: date,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("view_reports")),
):
    """
    Get financial summary and visits count for a specific date range.
    """
    tenant_id = current_user.tenant_id
    visit_revenue = await db.scalar(
        select(func.coalesce(func.sum(VisitPayment.amount), 0)).where(
            VisitPayment.tenant_id == tenant_id,
            VisitPayment.payment_date >= start_date,
            VisitPayment.payment_date <= end_date,
        )
    )
    surgery_revenue = await db.scalar(
        select(func.coalesce(func.sum(SurgeryPayment.amount), 0)).where(
            SurgeryPayment.tenant_id == tenant_id,
            SurgeryPayment.payment_date >= start_date,
            SurgeryPayment.payment_date <= end_date,
        )
    )
    completed_visit_revenue = await db.scalar(
        select(func.coalesce(func.sum(Visit.cost), 0)).where(
            Visit.tenant_id == tenant_id,
            Visit.visit_date >= start_date,
            Visit.visit_date <= end_date,
            Visit.queue_status == "completed",
        )
    )
    completed_surgery_revenue = await db.scalar(
        select(func.coalesce(func.sum(Surgery.cost), 0)).where(
            Surgery.tenant_id == tenant_id,
            Surgery.surgery_date >= start_date,
            Surgery.surgery_date <= end_date,
            Surgery.status == "completed",
        )
    )
    completed_service_revenue = Decimal(str(completed_visit_revenue or 0)) + Decimal(str(completed_surgery_revenue or 0))

    total_visits = await db.scalar(
        select(func.count(Visit.id)).where(
            Visit.tenant_id == tenant_id,
            Visit.visit_date >= start_date,
            Visit.visit_date <= end_date,
            Visit.queue_status != "cancelled",
        )
    )
    waiting_count = await db.scalar(
        select(func.count(Visit.id)).where(
            Visit.tenant_id == tenant_id,
            Visit.visit_date >= start_date,
            Visit.visit_date <= end_date,
            Visit.queue_status == "waiting",
        )
    )
    booked_count = await db.scalar(
        select(func.count(Visit.id)).where(
            Visit.tenant_id == tenant_id,
            Visit.visit_date >= start_date,
            Visit.visit_date <= end_date,
            Visit.queue_status == "scheduled",
        )
    )
    total_patients = await db.scalar(
        select(func.count())
        .select_from(Patient)
        .where(
            Patient.tenant_id == tenant_id,
            func.date(Patient.created_at) <= end_date,
        )
    )
    total_revenue = Decimal(str(visit_revenue or 0)) + Decimal(str(surgery_revenue or 0))

    expense_query = select(func.coalesce(func.sum(Expense.amount), 0)).where(
        Expense.tenant_id == current_user.tenant_id,
        Expense.date >= start_date,
        Expense.date <= end_date,
    )
    total_expenses = await db.scalar(expense_query)

    # 5. Calculate Net Profit
    total_expenses = Decimal(str(total_expenses or 0))
    net_profit = completed_service_revenue - total_expenses

    return ReportSummaryResponse(
        total_patients=total_patients or 0,
        completed_service_revenue=completed_service_revenue,
        total_revenue=total_revenue,
        total_expenses=total_expenses,
        net_profit=net_profit,
        total_visits=total_visits,
        waiting_count=waiting_count or 0,
        booked_count=booked_count or 0,
        start_date=start_date,
        end_date=end_date,
    )


@router.get("/transactions", response_model=List[TransactionResponse])
async def get_report_transactions(
    start_date: date,
    end_date: date,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("view_reports")),
):
    """
    Get a unified list of all transactions (visits, surgeries, expenses, new patients)
    for a specific date range.
    """
    transactions = []

    # 1. Visit payments (Money In)
    visit_query = (
        select(VisitPayment, Patient.first_name, Patient.last_name)
        .join(Visit, VisitPayment.visit_id == Visit.id)
        .join(Patient, Visit.patient_id == Patient.id)
        .where(
            VisitPayment.tenant_id == current_user.tenant_id,
            VisitPayment.payment_date >= start_date,
            VisitPayment.payment_date <= end_date,
        )
    )
    visits = (await db.execute(visit_query)).all()
    for payment, f_name, l_name in visits:
        transactions.append(
            TransactionResponse(
                id=str(payment.id),
                date=payment.payment_date,
                type="visit",
                description=f"Visit payment - {f_name} {l_name}",
                amount=payment.amount,
            )
        )

    # 2. Surgery payments (Money In)
    surgery_query = (
        select(SurgeryPayment, Patient.first_name, Patient.last_name)
        .join(Surgery, SurgeryPayment.surgery_id == Surgery.id)
        .join(Patient, Surgery.patient_id == Patient.id)
        .where(
            SurgeryPayment.tenant_id == current_user.tenant_id,
            SurgeryPayment.payment_date >= start_date,
            SurgeryPayment.payment_date <= end_date,
        )
    )
    surgeries = (await db.execute(surgery_query)).all()
    for payment, f_name, l_name in surgeries:
        transactions.append(
            TransactionResponse(
                id=str(payment.id),
                date=payment.payment_date,
                type="surgery",
                description=f"Surgery payment - {f_name} {l_name}",
                amount=payment.amount,
            )
        )

    # 3. Expenses (Money Out)
    expense_query = select(Expense).where(
        Expense.tenant_id == current_user.tenant_id,
        Expense.date >= start_date,
        Expense.date <= end_date,
    )
    expenses = (await db.execute(expense_query)).scalars().all()
    for e in expenses:
        transactions.append(
            TransactionResponse(
                id=str(e.id),
                date=e.date,
                type="expense",
                description=f"{e.name} ({e.category})",
                amount=-e.amount,  # Negative means money out
            )
        )

    # 4. New Patients (No money, just event)
    patient_query = select(Patient).where(
        Patient.tenant_id == current_user.tenant_id,
        func.date(Patient.created_at) >= start_date,
        func.date(Patient.created_at) <= end_date,
    )
    patients = (await db.execute(patient_query)).scalars().all()
    for p in patients:
        transactions.append(
            TransactionResponse(
                id=str(p.id),
                date=p.created_at.date(),
                type="patient",
                description=f"{p.first_name} {p.last_name} ({p.code})",
                amount=Decimal("0.00"),
            )
        )

    # Sort by date descending
    transactions.sort(key=lambda x: x.date, reverse=True)
    return transactions
