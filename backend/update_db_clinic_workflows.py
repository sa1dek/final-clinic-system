"""Apply additive PostgreSQL changes for the clinic visit workflows."""

import asyncio

from sqlalchemy import text

from app.database.session import engine


STATEMENTS = [
    "ALTER TABLE visits ADD COLUMN IF NOT EXISTS visit_time TIME",
    "ALTER TABLE visits ALTER COLUMN queue_status SET DEFAULT 'scheduled'",
    "UPDATE visits SET queue_status = 'in_progress' WHERE queue_status = 'in-progress'",
    "ALTER TABLE expenses ADD COLUMN IF NOT EXISTS employee_id UUID",
    "ALTER TABLE expenses ADD COLUMN IF NOT EXISTS employee_name VARCHAR(255)",
    """
    DO $$ BEGIN
        IF NOT EXISTS (
            SELECT 1 FROM pg_constraint
            WHERE conname = 'fk_expenses_employee_id' AND conrelid = 'expenses'::regclass
        ) THEN
            ALTER TABLE expenses
            ADD CONSTRAINT fk_expenses_employee_id
            FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE SET NULL;
        END IF;
    END $$
    """,
    "CREATE INDEX IF NOT EXISTS ix_expenses_employee_id ON expenses (employee_id)",
    """
    CREATE TABLE IF NOT EXISTS visit_payments (
        id UUID PRIMARY KEY,
        tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        visit_id UUID NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
        created_by UUID REFERENCES users(id) ON DELETE SET NULL,
        amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
        payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
    """,
    "CREATE INDEX IF NOT EXISTS ix_visit_payments_tenant_id ON visit_payments (tenant_id)",
    "CREATE INDEX IF NOT EXISTS ix_visit_payments_visit_id ON visit_payments (visit_id)",
    "CREATE INDEX IF NOT EXISTS ix_visit_payments_payment_date ON visit_payments (payment_date)",
    "ALTER TABLE visit_payments ENABLE ROW LEVEL SECURITY",
    "DROP POLICY IF EXISTS tenant_isolation_policy ON visit_payments",
    """
    CREATE POLICY tenant_isolation_policy ON visit_payments
    FOR ALL
    USING (tenant_id = nullif(current_setting('app.current_tenant', true), '')::uuid)
    WITH CHECK (tenant_id = nullif(current_setting('app.current_tenant', true), '')::uuid)
    """,
    "ALTER TABLE expenses ENABLE ROW LEVEL SECURITY",
    "DROP POLICY IF EXISTS tenant_isolation_policy ON expenses",
    """
    CREATE POLICY tenant_isolation_policy ON expenses
    FOR ALL
    USING (tenant_id = nullif(current_setting('app.current_tenant', true), '')::uuid)
    WITH CHECK (tenant_id = nullif(current_setting('app.current_tenant', true), '')::uuid)
    """,
]


async def update() -> None:
    async with engine.begin() as connection:
        for statement in STATEMENTS:
            await connection.execute(text(statement))
    print("Clinic workflow database migration completed.")


if __name__ == "__main__":
    asyncio.run(update())
