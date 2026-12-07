from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from typing import List
import uuid

from sqlalchemy.orm import selectinload
from app.database.session import get_db
from app.models.employee import Employee
from app.models.role import Role
from app.models.user import User
from app.schemas.employee import (
    EmployeeCreate,
    EmployeeResponse,
    EmployeeBulkDelete,
    EmployeeUpdate,
)
from app.api.deps import require_permission

router = APIRouter()


@router.get("/", response_model=List[EmployeeResponse])
async def get_employees(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_staff")),
):
    """Get all employees for the current tenant."""
    result = await db.execute(
        select(Employee)
        .options(selectinload(Employee.role))  # Load role
        .where(Employee.tenant_id == current_user.tenant_id)
        .order_by(Employee.created_at.desc())
    )
    return result.scalars().all()


@router.post("/", response_model=EmployeeResponse, status_code=status.HTTP_201_CREATED)
async def create_employee(
    payload: EmployeeCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_staff")),
):
    """Create a new employee."""
    if payload.role_id and not await db.scalar(select(Role.id).where(
        Role.id == payload.role_id, Role.tenant_id == current_user.tenant_id
    )):
        raise HTTPException(status_code=404, detail="Role not found in this clinic")
    new_employee = Employee(**payload.model_dump(), tenant_id=current_user.tenant_id)
    db.add(new_employee)
    await db.commit()
    await db.refresh(new_employee)
    return new_employee


@router.patch("/{employee_id}", response_model=EmployeeResponse)
async def update_employee(
    employee_id: uuid.UUID,
    payload: EmployeeUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_staff")),
):
    """Update an existing employee's details."""
    result = await db.execute(
        select(Employee).where(
            Employee.id == employee_id, Employee.tenant_id == current_user.tenant_id
        )
    )
    employee = result.scalar_one_or_none()

    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    # Update only the fields provided
    update_data = payload.model_dump(exclude_unset=True)
    if update_data.get("role_id") and not await db.scalar(select(Role.id).where(
        Role.id == update_data["role_id"], Role.tenant_id == current_user.tenant_id
    )):
        raise HTTPException(status_code=404, detail="Role not found in this clinic")
    for key, value in update_data.items():
        setattr(employee, key, value)

    await db.commit()
    await db.refresh(employee)
    return employee


@router.post("/bulk-delete", status_code=status.HTTP_204_NO_CONTENT)
async def bulk_delete_employees(
    payload: EmployeeBulkDelete,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("manage_staff")),
):
    """Bulk delete employees."""
    if not payload.employee_ids:
        return None
    stmt = delete(Employee).where(
        Employee.id.in_(payload.employee_ids),
        Employee.tenant_id == current_user.tenant_id,
    )
    await db.execute(stmt)
    await db.commit()
    return None
