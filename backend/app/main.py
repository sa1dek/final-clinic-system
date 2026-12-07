from fastapi.staticfiles import StaticFiles
from fastapi import FastAPI
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from app.config.settings import settings
from app.config.storage import UPLOADS_DIR
from app.database.session import engine
from sqlalchemy import text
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

UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    openapi_url="/api/v1/openapi.json",
)
app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")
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
