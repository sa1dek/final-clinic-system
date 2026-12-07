import unittest
import asyncio
import uuid
from datetime import date, datetime, time, timezone
from decimal import Decimal

from pydantic import ValidationError

from app.schemas.visit import VisitCreate, VisitResponse
from app.schemas.visit_payment import VisitPaymentCreate, VisitPaymentResponse
from app.api.v1.visits import add_visit_payment
from fastapi import HTTPException
from types import SimpleNamespace


class VisitSchedulingSchemaTests(unittest.TestCase):
    def test_new_visit_keeps_its_scheduled_time_and_defaults_to_booked(self):
        visit = VisitCreate(
            patient_id=uuid.uuid4(),
            visit_date=date(2026, 12, 10),
            visit_time=time(10, 30),
            chief_complaint="Knee pain",
        )

        self.assertEqual(visit.visit_time, time(10, 30))
        self.assertEqual(visit.queue_status, "scheduled")

    def test_visit_status_rejects_values_outside_the_lifecycle(self):
        with self.assertRaises(ValidationError):
            VisitCreate(
                patient_id=uuid.uuid4(),
                visit_date=date(2026, 12, 10),
                visit_time=time(10, 30),
                chief_complaint="Knee pain",
                queue_status="somewhere_else",
            )

    def test_visit_payment_state_tracks_partial_and_full_payments(self):
        now = datetime.now(timezone.utc)
        common = {
            "id": uuid.uuid4(),
            "tenant_id": uuid.uuid4(),
            "patient_id": uuid.uuid4(),
            "visit_date": date(2026, 12, 10),
            "visit_time": time(10, 30),
            "chief_complaint": "Knee pain",
            "cost": Decimal("500.00"),
            "created_by": None,
            "created_at": now,
        }
        payment = VisitPaymentResponse(
            id=uuid.uuid4(),
            amount=Decimal("200.00"),
            payment_date=date(2026, 12, 2),
            created_at=now,
        )
        visit = VisitResponse(**common, payments=[payment])
        self.assertEqual(visit.paid_amount, Decimal("200.00"))
        self.assertEqual(visit.balance_due, Decimal("300.00"))
        self.assertEqual(visit.payment_status, "partial")

    def test_payment_amount_must_be_positive(self):
        with self.assertRaises(ValidationError):
            VisitPaymentCreate(amount=0)

    def test_visit_cost_cannot_be_negative_when_updating(self):
        from app.schemas.visit import VisitUpdate

        with self.assertRaises(ValidationError):
            VisitUpdate(cost=-1)


class VisitPaymentApiTests(unittest.TestCase):
    def test_payment_cannot_exceed_remaining_balance(self):
        tenant_id = uuid.uuid4()
        visit = SimpleNamespace(tenant_id=tenant_id, id=uuid.uuid4(), cost=Decimal("100"), payments=[])
        database = FakeVisitDatabase(visit)
        user = SimpleNamespace(id=uuid.uuid4(), tenant_id=tenant_id)

        with self.assertRaises(HTTPException) as error:
            asyncio.run(add_visit_payment(visit.id, VisitPaymentCreate(amount=101), database, user))

        self.assertEqual(error.exception.status_code, 422)
        self.assertEqual(database.added, [])

    def test_payment_for_a_visit_outside_the_tenant_is_not_found(self):
        tenant_id = uuid.uuid4()
        database = FakeVisitDatabase(None)
        user = SimpleNamespace(id=uuid.uuid4(), tenant_id=tenant_id)

        with self.assertRaises(HTTPException) as error:
            asyncio.run(add_visit_payment(uuid.uuid4(), VisitPaymentCreate(amount=10), database, user))

        self.assertEqual(error.exception.status_code, 404)


class FakeVisitResult:
    def __init__(self, visit):
        self.visit = visit

    def scalar_one_or_none(self):
        return self.visit


class FakeVisitDatabase:
    def __init__(self, visit):
        self.visit = visit
        self.added = []

    async def execute(self, _statement):
        return FakeVisitResult(self.visit)

    def add(self, record):
        self.added.append(record)

    async def commit(self):
        return None


if __name__ == "__main__":
    unittest.main()
