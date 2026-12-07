import asyncio
from sqlalchemy import text
from app.database.session import engine


async def update():
    async with engine.begin() as conn:
        # Add medical_history column
        try:
            await conn.execute(
                text(
                    "ALTER TABLE patients ADD COLUMN medical_history JSONB DEFAULT '{}'::jsonb NOT NULL;"
                )
            )
            print("Added medical_history to patients.")
        except Exception as e:
            print(f"Column exists: {e}")

        # Create radiology table
        try:
            await conn.execute(text("""
                CREATE TABLE radiology (
                    id UUID PRIMARY KEY,
                    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
                    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
                    visit_id UUID REFERENCES visits(id) ON DELETE SET NULL,
                    imaging_type VARCHAR(100) NOT NULL,
                    body_part VARCHAR(100) NOT NULL,
                    findings TEXT,
                    image_url VARCHAR(500),
                    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
                );
            """))
            print("Created radiology table.")
        except Exception as e:
            print(f"Table exists: {e}")

        try:
            await conn.execute(text("ALTER TABLE radiology ENABLE ROW LEVEL SECURITY;"))
            await conn.execute(
                text(
                    "CREATE POLICY tenant_isolation_policy ON radiology FOR ALL USING (tenant_id = current_setting('app.current_tenant', true)::uuid);"
                )
            )
            print("RLS applied to radiology.")
        except Exception as e:
            print(f"RLS exists: {e}")


if __name__ == "__main__":
    asyncio.run(update())
