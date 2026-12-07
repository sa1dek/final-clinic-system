import mimetypes
import os
import uuid
from pathlib import Path

UPLOADS_DIR = Path(__file__).resolve().parents[2] / "uploads"


def build_upload_path(tenant_id: uuid.UUID | str, filename: str) -> str:
    """Create an object path scoped to a tenant."""
    tenant = str(uuid.UUID(str(tenant_id)))
    if not filename or filename in {".", ".."} or Path(filename).name != filename:
        raise ValueError("Invalid upload filename")
    if "\\" in filename or "\x00" in filename:
        raise ValueError("Invalid upload filename")
    return f"{tenant}/{filename}"


def local_upload_path(pathname: str, base_dir: Path | None = None) -> Path:
    """Resolve a local upload path without allowing directory traversal."""
    normalized = pathname.replace("\\", "/").lstrip("/")
    if not normalized or "\x00" in normalized:
        raise ValueError("Invalid upload path")
    root = (base_dir or UPLOADS_DIR).resolve()
    candidate = (root / normalized).resolve()
    if not candidate.is_relative_to(root):
        raise ValueError("Invalid upload path")
    return candidate


def blob_storage_enabled() -> bool:
    return bool(
        os.getenv("BLOB_READ_WRITE_TOKEN")
        or (os.getenv("VERCEL_OIDC_TOKEN") and os.getenv("BLOB_STORE_ID"))
        or os.getenv("VERCEL")
    )


async def save_upload(pathname: str, content: bytes, content_type: str) -> str:
    """Save to private Vercel Blob in production or the local volume in development."""
    if blob_storage_enabled():
        from vercel.blob import put_blob

        uploaded = await put_blob(
            pathname,
            content,
            access="private",
            content_type=content_type,
            add_random_suffix=False,
        )
        return f"/uploads/{uploaded.pathname}"

    destination = local_upload_path(pathname)
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(content)
    return f"/uploads/{pathname}"


async def read_upload(pathname: str) -> tuple[bytes, str]:
    """Read a local or private Blob object for authenticated delivery."""
    if blob_storage_enabled():
        from vercel.blob import BlobNotFoundError, get_blob

        try:
            result = await get_blob(pathname, access="private")
        except BlobNotFoundError:
            raise FileNotFoundError(pathname)
        return result.body, result.metadata.content_type or "application/octet-stream"

    file_path = local_upload_path(pathname)
    if not file_path.is_file():
        raise FileNotFoundError(pathname)
    return file_path.read_bytes(), mimetypes.guess_type(file_path.name)[0] or "application/octet-stream"
