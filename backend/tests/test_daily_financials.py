import asyncio
import unittest
import uuid
from datetime import date
from decimal import Decimal
from types import SimpleNamespace

from app.api.v1.dashboard import get_chart_data, get_dashboard_stats
from app.api.v1.reports import get_report_summary


class Result:
    def __init__(self, value=None, rows=None):
        self.value = value
        self.rows = rows or []

    def scalar(self):
        return self.value

    def one(self):
        return self.value

    def __iter__(self):
        return iter(self.rows)


class FinancialDatabase:
    async def scalar(self, statement):
        sql = str(statement).lower()
        params = set(statement.compile().params.values())
        if "waiting" in params:
            return 1
        if "scheduled" in params:
            return 3
        if "visit_payments.amount" in sql:
            return Decimal("100")
        if "surgery_payments.amount" in sql:
            return Decimal("30")
        if "visits.cost" in sql:
            return Decimal("200")
        if "surgeries.cost" in sql:
            return Decimal("50")
        if "expenses.amount" in sql:
            return Decimal("20")
        if "patients" in sql:
            return 7
        if "visits" in sql and "queue_status" in sql and "waiting" in sql:
            return 1
        if "visits" in sql and "queue_status" in sql and "scheduled" in sql:
            return 3
        if "count(visits.id)" in sql:
            return 5
        if "count(*)" in sql and "from visits" in sql:
            if "waiting" in sql:
                return 1
            if "scheduled" in sql:
                return 3
            return 5
        if "visits" in sql and "queue_status" in sql and "waiting" in sql:
            return 1
        if "visits" in sql and "queue_status" in sql and "scheduled" in sql:
            return 3
        return 0

    async def execute(self, statement):
        sql = str(statement).lower()
        today = date.today()
        if "from visits" in sql:
            return Result(rows=[SimpleNamespace(revenue_date=today, revenue=Decimal("200"))])
        if "from surgeries" in sql:
            return Result(rows=[SimpleNamespace(revenue_date=today, revenue=Decimal("50"))])
        if "visit_payments" in sql:
            return Result(rows=[SimpleNamespace(payment_date=today, revenue=Decimal("100"))])
        if "surgery_payments" in sql:
            return Result(rows=[SimpleNamespace(payment_date=today, revenue=Decimal("30"))])
        if "expenses" in sql:
            return Result(rows=[SimpleNamespace(date=today, expense=Decimal("20"))])
        return Result()


class DailyFinancialReportTests(unittest.TestCase):
    def setUp(self):
        self.user = SimpleNamespace(tenant_id=uuid.uuid4())
        self.database = FinancialDatabase()

    def test_dashboard_returns_the_six_quick_overview_metrics(self):
        result = asyncio.run(get_dashboard_stats(self.database, self.user))
        self.assertEqual(result["total_patients"], 7)
        self.assertEqual(result["today_visits"], 5)
        self.assertEqual(result["today_revenue"], 250.0)
        self.assertEqual(result["today_expenses"], 20.0)
        self.assertEqual(result["today_waiting"], 1)
        self.assertEqual(result["today_not_arrived"], 3)
        self.assertNotIn("today_collected", result)
        self.assertNotIn("today_net_profit", result)
        self.assertNotIn("monthly_revenue", result)

    def test_daily_chart_combines_completed_visit_and_surgery_revenue(self):
        result = asyncio.run(get_chart_data("day", self.database, self.user))
        self.assertEqual(result["revenue"], [250.0])
        self.assertEqual(result["expenses"], [20.0])

    def test_report_summary_includes_all_eight_dashboard_metrics_for_selected_day(self):
        result = asyncio.run(
            get_report_summary(date.today(), date.today(), self.database, self.user)
        )
        self.assertEqual(result.total_revenue, Decimal("130"))
        self.assertEqual(result.completed_service_revenue, Decimal("250"))
        self.assertEqual(result.total_expenses, Decimal("20"))
        self.assertEqual(result.net_profit, Decimal("230"))
        self.assertEqual(result.total_visits, 5)
        self.assertEqual(result.total_patients, 7)
        self.assertEqual(result.waiting_count, 1)
        self.assertEqual(result.booked_count, 3)


if __name__ == "__main__":
    unittest.main()
