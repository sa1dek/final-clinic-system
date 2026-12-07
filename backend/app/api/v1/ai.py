from fastapi import APIRouter, Depends
from app.schemas.ai import AIAnalysisRequest, AIAnalysisResponse
from app.ai.client import analyze_case
from app.models.user import User
from app.models.tenant import Tenant
from app.api.deps import get_current_user, require_permission
from app.database.session import get_db
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

router = APIRouter()


@router.post("/analyze", response_model=AIAnalysisResponse)
async def analyze(
    payload: AIAnalysisRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("use_ai")),
):
    # Get tenant to find specialty
    result = await db.execute(select(Tenant).where(Tenant.id == current_user.tenant_id))
    tenant = result.scalar_one_or_none()
    specialty = tenant.specialty if tenant else "General Medicine"

    return await analyze_case(payload, specialty)
