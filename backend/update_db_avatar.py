import asyncio
from sqlalchemy import text
from app.database.session import engine


async def update():
    async with engine.begin() as conn:
        try:
            await conn.execute(
                text("ALTER TABLE users ADD COLUMN avatar_url VARCHAR(500);")
            )
            print("Added avatar_url to users.")
        except Exception as e:
            print(f"Column exists: {e}")


asyncio.run(update())
