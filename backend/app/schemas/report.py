from pydantic import BaseModel
from decimal import Decimal
from datetime import date
from typing import List, Optional


class ReportSummaryResponse(BaseModel):
    total_patients: int
    completed_service_revenue: Decimal
    total_revenue: Decimal
    total_expenses: Decimal
    net_profit: Decimal
    total_visits: int
    waiting_count: int
    booked_count: int
    start_date: date
    end_date: date


class TransactionResponse(BaseModel):
    id: str
    date: date
    type: str  # 'visit', 'surgery', 'expense', 'patient'
    description: str
    amount: Decimal  # Positive for revenue, negative for expense, 0 for registration
