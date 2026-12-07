from datetime import date
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from typing import List
import uuid

from app.database.session import get_db
from app.models.expense import Expense
from app.models.employee import Employee
from app.models.user import User
from app.schemas.expense import (
    ExpenseCreate,
    ExpenseUpdate,
    ExpenseResponse,
    ExpenseBulkDelete,
)
from app.api.deps import require_permission

router = APIRouter()


@router.get("/", response_model=List[ExpenseResponse])
async def get_expenses(
    expense_date: date | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_expenses")),
):
    """Get all expenses for the current tenant."""
    query = select(Expense).where(Expense.tenant_id == current_user.tenant_id)
    if expense_date:
        query = query.where(Expense.date == expense_date)
    result = await db.execute(query.order_by(Expense.date.desc(), Expense.created_at.desc()))
    return result.scalars().all()


@router.get("/employees")
async def get_expense_employees(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_expenses")),
):
    result = await db.execute(
        select(Employee.id, Employee.name)
        .where(Employee.tenant_id == current_user.tenant_id, Employee.status == "active")
        .order_by(Employee.name.asc())
    )
    return [{"id": str(employee_id), "name": name} for employee_id, name in result.all()]


@router.post("/", response_model=ExpenseResponse, status_code=status.HTTP_201_CREATED)
async def create_expense(
    payload: ExpenseCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_expenses")),
):
    """Create a new expense."""
    employee_result = await db.execute(
        select(Employee).where(
            Employee.id == payload.employee_id,
            Employee.tenant_id == current_user.tenant_id,
            Employee.status == "active",
        )
    )
    employee = employee_result.scalar_one_or_none()
    if employee is None:
        raise HTTPException(status_code=422, detail="Select an active employee from this clinic")
    new_expense = Expense(
        **payload.model_dump(),
        tenant_id=current_user.tenant_id,
        employee_name=employee.name,
    )
    db.add(new_expense)
    await db.commit()
    await db.refresh(new_expense)
    return new_expense


@router.post("/bulk-delete", status_code=status.HTTP_204_NO_CONTENT)
async def bulk_delete_expenses(
    payload: ExpenseBulkDelete,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_expenses")),
):
    """Bulk delete expenses for the current tenant."""
    if not payload.expense_ids:
        return None

    stmt = delete(Expense).where(
        Expense.id.in_(payload.expense_ids), Expense.tenant_id == current_user.tenant_id
    )
    await db.execute(stmt)
    await db.commit()
    return None
