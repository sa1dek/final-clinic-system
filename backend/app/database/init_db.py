import asyncio
from sqlalchemy import text
from app.database.base import Base
from app.database.session import engine
from app.models import *  # Import all models so Base knows them


async def init_db():
    """
    Initialize the database schema and apply Row-Level Security (RLS).
    """
    async with engine.begin() as conn:
        print("Creating tables...")
        await conn.run_sync(Base.metadata.create_all)

        print("Applying Row-Level Security (RLS)...")
        # Loop through all tables, skip 'tenants' as it is the root
        for table_name, table in Base.metadata.tables.items():
            if table_name in {"tenants", "users"}:
                continue

            # Check if the table has a tenant_id column
            if "tenant_id" in table.columns:
                print(f"Enabling RLS for table: {table_name}")
                await conn.execute(
                    text(f"ALTER TABLE {table_name} ENABLE ROW LEVEL SECURITY;")
                )

                # Create a policy that restricts access based on the current tenant set in the session
                await conn.execute(text(
                    f"DROP POLICY IF EXISTS tenant_isolation_policy ON {table_name}"
                ))
                await conn.execute(text(f"""
                    CREATE POLICY tenant_isolation_policy ON {table_name}
                    FOR ALL
                    USING (tenant_id = nullif(current_setting('app.current_tenant', true), '')::uuid)
                    WITH CHECK (tenant_id = nullif(current_setting('app.current_tenant', true), '')::uuid)
                """))

    print("Database initialized successfully!")


if __name__ == "__main__":
    asyncio.run(init_db())
