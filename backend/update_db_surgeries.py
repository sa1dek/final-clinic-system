import asyncio
from sqlalchemy import text
from app.database.session import engine


async def update():
    async with engine.begin() as conn:
        try:
            await conn.execute(
                text(
                    "ALTER TABLE surgeries ADD COLUMN paid_amount NUMERIC(10, 2) DEFAULT 0.00 NOT NULL;"
                )
            )
            print("Column paid_amount added to surgeries.")
        except Exception as e:
            print(f"Column might exist: {e}")

        try:
            # Command 1: Create Table
            await conn.execute(text("""
                CREATE TABLE surgery_payments (
                    id UUID PRIMARY KEY,
                    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
                    surgery_id UUID NOT NULL REFERENCES surgeries(id) ON DELETE CASCADE,
                    amount NUMERIC(10, 2) NOT NULL,
                    payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
                    notes VARCHAR(255),
                    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
                );
            """))
            print("Table surgery_payments created successfully.")
        except Exception as e:
            print(f"Table might exist: {e}")

        try:
            # Command 2: Enable RLS
            await conn.execute(
                text("ALTER TABLE surgery_payments ENABLE ROW LEVEL SECURITY;")
            )
            print("RLS enabled for surgery_payments.")
        except Exception as e:
            print(f"RLS might exist: {e}")

        try:
            # Command 3: Create Policy
            await conn.execute(text("""
                CREATE POLICY tenant_isolation_policy ON surgery_payments FOR ALL USING (tenant_id = current_setting('app.current_tenant', true)::uuid);
            """))
            print("Policy created for surgery_payments.")
        except Exception as e:
            print(f"Policy might exist: {e}")


if __name__ == "__main__":
    asyncio.run(update())
