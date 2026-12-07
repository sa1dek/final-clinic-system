from typing import AsyncGenerator
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.engine import URL, make_url
from app.config.settings import settings


def normalize_database_url(database_url: str) -> tuple[URL, dict[str, str]]:
    """Normalize provider PostgreSQL URLs for SQLAlchemy's asyncpg driver."""
    url = make_url(database_url)
    if url.drivername in {"postgres", "postgresql"}:
        url = url.set(drivername="postgresql+asyncpg")

    query = dict(url.query)
    sslmode = query.pop("sslmode", None)
    query.pop("channel_binding", None)
    url = url.set(query=query)
    connect_args = {"ssl": sslmode} if sslmode and sslmode != "disable" else {}
    return url, connect_args


database_url, database_connect_args = normalize_database_url(settings.DATABASE_URL)
engine = create_async_engine(
    database_url,
    echo=False,
    future=True,
    pool_pre_ping=True,
    pool_size=1,
    max_overflow=0,
    connect_args=database_connect_args,
)

# Create async session factory
AsyncSessionLocal = async_sessionmaker(
    bind=engine, class_=AsyncSession, expire_on_commit=False, autoflush=False
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """
    Dependency for FastAPI endpoints to get a database session.
    Automatically closes the session after the request.
    """
    async with AsyncSessionLocal() as session:
        yield session
