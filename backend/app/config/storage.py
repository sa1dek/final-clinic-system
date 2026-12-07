from pathlib import Path


# Keep user uploads in the backend data directory so both the upload route and
# FastAPI's /uploads static mount use the same persistent Docker volume.
UPLOADS_DIR = Path(__file__).resolve().parents[2] / "uploads"
