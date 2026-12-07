from fastapi import FastAPI, Depends, HTTPException
from fastapi.responses import JSONResponse, Response
from fastapi.middleware.cors import CORSMiddleware
from app.config.settings import settings
from app.config.storage import read_upload
from app.database.session import engine
from app.database.session import get_db
from app.api.deps import get_current_user
from app.models.radiology import Radiology
from app.models.user import User
from sqlalchemy import text, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.v1 import (
    auth,
    patients,
    visits,
    expenses,
    employees,
    roles,
    dashboard,
    surgeries,
    ai,
    radiology,
    reports,
    tenants,
    users,
    audit_logs,
)

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    openapi_url="/api/v1/openapi.json",
)
# Set up CORS (Allows the React frontend to talk to the backend)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register Routers
app.include_router(auth.router, prefix="/api/v1/auth", tags=["Authentication"])
app.include_router(patients.router, prefix="/api/v1/patients", tags=["Patients"])
app.include_router(visits.router, prefix="/api/v1/visits", tags=["Visits"])
app.include_router(expenses.router, prefix="/api/v1/expenses", tags=["Expenses"])
app.include_router(employees.router, prefix="/api/v1/employees", tags=["Employees"])
app.include_router(roles.router, prefix="/api/v1/roles", tags=["Roles"])
app.include_router(dashboard.router, prefix="/api/v1/dashboard", tags=["Dashboard"])
app.include_router(surgeries.router, prefix="/api/v1/surgeries", tags=["Surgeries"])
app.include_router(ai.router, prefix="/api/v1/ai", tags=["AI Assistant"])
app.include_router(radiology.router, prefix="/api/v1/radiology", tags=["Radiology"])
app.include_router(reports.router, prefix="/api/v1/reports", tags=["Reports"])
app.include_router(tenants.router, prefix="/api/v1/tenants", tags=["Tenants"])
app.include_router(users.router, prefix="/api/v1/users", tags=["Users"])
app.include_router(audit_logs.router, prefix="/api/v1/audit-logs", tags=["Audit Logs"])


@app.get("/uploads/{pathname:path}", include_in_schema=False)
async def get_upload(
    pathname: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Serve private clinic uploads only to their owning tenant."""
    if current_user.tenant_id is None:
        raise HTTPException(status_code=404, detail="File not found")

    safe_path = pathname.replace("\\", "/").lstrip("/")
    if not safe_path or any(segment in {".", ".."} for segment in safe_path.split("/")):
        raise HTTPException(status_code=404, detail="File not found")
    requested_url = f"/uploads/{safe_path}"
    first_segment = safe_path.split("/", 1)[0]
    tenant_scoped_path = first_segment == str(current_user.tenant_id)

    if not tenant_scoped_path:
        radiology_record = await db.scalar(
            select(Radiology.id).where(
                Radiology.image_url == requested_url,
                Radiology.tenant_id == current_user.tenant_id,
            )
        )
        avatar_record = await db.scalar(
            select(User.id).where(
                User.avatar_url == requested_url,
                User.tenant_id == current_user.tenant_id,
            )
        )
        if radiology_record is None and avatar_record is None:
            raise HTTPException(status_code=404, detail="File not found")

    try:
        content, media_type = await read_upload(safe_path)
    except (FileNotFoundError, ValueError):
        raise HTTPException(status_code=404, detail="File not found") from None

    headers = {"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"}
    return Response(content, media_type=media_type, headers=headers)


@app.get("/")
async def root():
    """Health check endpoint."""
    return {"message": "OmniClinic SaaS API is running!"}


@app.get("/api/v1/health")
async def health():
    try:
        async with engine.connect() as connection:
            await connection.execute(text("SELECT 1"))
    except Exception:
        return JSONResponse(
            status_code=503,
            content={"status": "error", "database": "unavailable", "version": settings.VERSION},
        )
    return {"status": "ok", "database": "ok", "version": settings.VERSION, "service": settings.PROJECT_NAME}
