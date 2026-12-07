from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
import uuid
from pathlib import Path
from app.config.storage import build_upload_path, save_upload
from app.database.session import get_db
from app.models.user import User
from app.api.deps import get_current_user
from app.schemas.auth import UserResponse
from sqlalchemy import select
from sqlalchemy.orm import selectinload



router = APIRouter()
MAX_AVATAR_SIZE = 5 * 1024 * 1024
IMAGE_SIGNATURES = {
    ".jpg": ("image/jpeg", lambda data: data.startswith(b"\xff\xd8\xff")),
    ".jpeg": ("image/jpeg", lambda data: data.startswith(b"\xff\xd8\xff")),
    ".png": ("image/png", lambda data: data.startswith(b"\x89PNG\r\n\x1a\n")),
    ".webp": ("image/webp", lambda data: data.startswith(b"RIFF") and data[8:12] == b"WEBP"),
    ".gif": ("image/gif", lambda data: data.startswith((b"GIF87a", b"GIF89a"))),
}


def validated_image_extension(content_type: str | None, filename: str | None) -> str:
    extension = Path(filename or "").suffix.lower()
    signature = IMAGE_SIGNATURES.get(extension)
    if not content_type or not signature or content_type.lower() != signature[0]:
        raise ValueError("Unsupported image format")
    return extension


@router.post("/me/avatar", response_model=UserResponse)
async def upload_avatar(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Upload a profile picture for the current user."""
    try:
        file_extension = validated_image_extension(file.content_type, file.filename)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    image_bytes = await file.read(MAX_AVATAR_SIZE + 1)
    if len(image_bytes) > MAX_AVATAR_SIZE:
        raise HTTPException(status_code=413, detail="Avatar image must be 5 MB or smaller")
    signature = IMAGE_SIGNATURES[file_extension][1]
    if not signature(image_bytes):
        raise HTTPException(status_code=400, detail="Image contents do not match the selected format")

    if current_user.tenant_id is None:
        raise HTTPException(status_code=400, detail="A clinic account is required to store an avatar")
    unique_filename = f"avatar_{uuid.uuid4()}{file_extension}"
    upload_path = build_upload_path(current_user.tenant_id, unique_filename)
    current_user.avatar_url = await save_upload(upload_path, image_bytes, file.content_type)
    await db.commit()
    await db.refresh(current_user)

    # We need to load the role to match the response schema
    result = await db.execute(
        select(User).where(User.id == current_user.id).options(selectinload(User.role))
    )
    return result.scalar_one()
