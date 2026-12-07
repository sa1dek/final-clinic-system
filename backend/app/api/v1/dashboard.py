from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from datetime import date, timedelta
from app.database.session import get_db
from app.models.patient import Patient
from app.models.visit import Visit
from app.models.surgery import Surgery
from app.models.expense import Expense
from app.models.user import User
from app.api.deps import get_current_user

router = APIRouter()


# Helper function to get day name
def get_day_name(d: date):
    days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    return days[d.weekday()]


@router.get("/stats")
async def get_dashboard_stats(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
):
    """Get live dashboard statistics for the current tenant."""
    tenant_id = current_user.tenant_id
    today = date.today()
    today_revenue = await db.scalar(
        select(func.coalesce(func.sum(Visit.cost), 0)).where(
            Visit.tenant_id == tenant_id,
            Visit.visit_date == today,
            Visit.queue_status == "completed",
        )
    )
    today_surgery_revenue = await db.scalar(
        select(func.coalesce(func.sum(Surgery.cost), 0)).where(
            Surgery.tenant_id == tenant_id,
            Surgery.surgery_date == today,
            Surgery.status == "completed",
        )
    )
    today_revenue = float(today_revenue or 0) + float(today_surgery_revenue or 0)

    # 1. Total Patients
    patients_count = await db.scalar(
        select(func.count()).select_from(Patient).where(Patient.tenant_id == tenant_id)
    )

    # 2. Today Visits
    today_visits = await db.scalar(
        select(func.count())
        .select_from(Visit)
        .where(
            Visit.tenant_id == tenant_id,
            Visit.visit_date == today,
            Visit.queue_status != "cancelled",
        )
    )

    today_waiting = await db.scalar(
        select(func.count()).select_from(Visit).where(
            Visit.tenant_id == tenant_id,
            Visit.visit_date == today,
            Visit.queue_status == "waiting",
        )
    )
    today_not_arrived = await db.scalar(
        select(func.count()).select_from(Visit).where(
            Visit.tenant_id == tenant_id,
            Visit.visit_date == today,
            Visit.queue_status == "scheduled",
        )
    )

    today_expenses = float(await db.scalar(
        select(func.coalesce(func.sum(Expense.amount), 0)).where(
            Expense.tenant_id == tenant_id,
            Expense.date == today,
        )
    ) or 0)
    return {
        "total_patients": patients_count,
        "today_visits": today_visits,
        "today_revenue": today_revenue,
        "today_expenses": today_expenses,
        "today_waiting": today_waiting or 0,
        "today_not_arrived": today_not_arrived or 0,
    }


@router.get("/today-visits")
async def get_today_visits(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
):
    today = date.today()
    result = await db.execute(
        select(Visit)
        .options(selectinload(Visit.patient), selectinload(Visit.payments))
        .where(Visit.tenant_id == current_user.tenant_id, Visit.visit_date == today)
        .order_by(Visit.visit_time.asc().nullslast(), Visit.created_at.asc())
    )
    return result.scalars().all()


@router.get("/chart-data")
async def get_chart_data(
    period: str = "week",  # 'week' or 'month'
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get revenue and expenses grouped by date for charts."""
    tenant_id = current_user.tenant_id
    today = date.today()

    if period == "week":
        start_date = today - timedelta(days=6)
    elif period == "day":
        start_date = today
    elif period == "month":
        start_date = today.replace(day=1)
    else:
        raise HTTPException(status_code=422, detail="period must be 'day', 'week' or 'month'")

    # Report earned revenue by service date; cash collections are shown
    # separately in the reports' collected-amount metric.
    visit_query = (
        select(Visit.visit_date.label("revenue_date"), func.sum(Visit.cost).label("revenue"))
        .where(
            Visit.tenant_id == tenant_id,
            Visit.visit_date >= start_date,
            Visit.visit_date <= today,
            Visit.queue_status == "completed",
        )
        .group_by(Visit.visit_date)
    )

    visits_res = await db.execute(visit_query)
    visits_data = {str(row.revenue_date): float(row.revenue) for row in visits_res}

    surgery_query = (
        select(Surgery.surgery_date.label("revenue_date"), func.sum(Surgery.cost).label("revenue"))
        .where(
            Surgery.tenant_id == tenant_id,
            Surgery.surgery_date >= start_date,
            Surgery.surgery_date <= today,
            Surgery.status == "completed",
        )
        .group_by(Surgery.surgery_date)
    )
    surgery_res = await db.execute(surgery_query)
    for row in surgery_res:
        date_key = str(row.revenue_date)
        visits_data[date_key] = visits_data.get(date_key, 0) + float(row.revenue)

    # Aggregate Expenses by Date
    expense_query = (
        select(Expense.date, func.sum(Expense.amount).label("expense"))
        .where(
            Expense.tenant_id == tenant_id,
            Expense.date >= start_date,
            Expense.date <= today,
        )
        .group_by(Expense.date)
    )

    expenses_res = await db.execute(expense_query)
    expenses_data = {str(row.date): float(row.expense) for row in expenses_res}

    # Build the timeline
    labels = []
    revenue_data = []
    expense_data = []

    current_date = start_date
    while current_date <= today:
        date_str = str(current_date)
        if period == "week":
            labels.append(get_day_name(current_date))
        else:
            labels.append(current_date.strftime("%d %b"))

        revenue_data.append(visits_data.get(date_str, 0))
        expense_data.append(expenses_data.get(date_str, 0))
        current_date += timedelta(days=1)

    return {"labels": labels, "revenue": revenue_data, "expenses": expense_data}
