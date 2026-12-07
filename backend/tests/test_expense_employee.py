import unittest
import uuid
import asyncio
from datetime import date

from pydantic import ValidationError

from app.schemas.expense import ExpenseCreate
from app.api.v1.expenses import create_expense
from fastapi import HTTPException
from types import SimpleNamespace


class ExpenseEmployeeSchemaTests(unittest.TestCase):
    def test_new_expense_requires_an_employee(self):
        with self.assertRaises(ValidationError):
            ExpenseCreate(name="Supplies", category="supplies", amount=100, date=date(2026, 12, 2))

    def test_new_expense_accepts_employee_id(self):
        employee_id = uuid.uuid4()
        expense = ExpenseCreate(
            name="Supplies",
            category="supplies",
            amount=100,
            date=date(2026, 12, 2),
            employee_id=employee_id,
        )
        self.assertEqual(expense.employee_id, employee_id)

    def test_expense_rejects_employee_not_in_the_clinic(self):
        tenant_id = uuid.uuid4()
        database = FakeExpenseDatabase(None)
        user = SimpleNamespace(id=uuid.uuid4(), tenant_id=tenant_id)
        payload = ExpenseCreate(name="Supplies", category="supplies", amount=100, date=date(2026, 12, 2), employee_id=uuid.uuid4())

        with self.assertRaises(HTTPException) as error:
            asyncio.run(create_expense(payload, database, user))

        self.assertEqual(error.exception.status_code, 422)
        self.assertEqual(database.added, [])


class FakeExpenseResult:
    def __init__(self, employee):
        self.employee = employee

    def scalar_one_or_none(self):
        return self.employee


class FakeExpenseDatabase:
    def __init__(self, employee):
        self.employee = employee
        self.added = []

    async def execute(self, _statement):
        return FakeExpenseResult(self.employee)

    def add(self, record):
        self.added.append(record)

    async def commit(self):
        return None

    async def refresh(self, _record):
        return None


if __name__ == "__main__":
    unittest.main()
