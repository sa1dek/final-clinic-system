import asyncio
from sqlalchemy import text
from app.database.session import engine


async def update():
    async with engine.begin() as conn:
        try:
            await conn.execute(
                text(
                    "ALTER TABLE employees ADD COLUMN role_id UUID REFERENCES roles(id) ON DELETE SET NULL;"
                )
            )
            print("Column role_id added successfully to employees table.")
        except Exception as e:
            print(f"Error (might already exist): {e}")


if __name__ == "__main__":
    asyncio.run(update())
