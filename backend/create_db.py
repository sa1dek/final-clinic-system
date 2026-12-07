import asyncio
import asyncpg
from app.config.settings import settings


async def create_database():
    # Replace async driver with standard driver for asyncpg
    url = settings.DATABASE_URL.replace("postgresql+asyncpg://", "postgresql://")

    # Connect to the default 'postgres' database to create the new one
    base_url = url.rsplit("/", 1)[0] + "/postgres"
    db_name = url.rsplit("/", 1)[1]

    print(f"Connecting to PostgreSQL to create database '{db_name}'...")
    try:
        conn = await asyncpg.connect(base_url)
        safe_db_name = '"' + db_name.replace('"', '""') + '"'
        await conn.execute(f"CREATE DATABASE {safe_db_name};")
        print(f"Database '{db_name}' created successfully!")
        await conn.close()
    except asyncpg.exceptions.DuplicateDatabaseError:
        print(f"Database '{db_name}' already exists.")
    except Exception as e:
        print(f"Error: {e}")


if __name__ == "__main__":
    asyncio.run(create_database())
