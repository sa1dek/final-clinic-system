import unittest
import uuid
import asyncio
from pathlib import Path
from tempfile import TemporaryDirectory
import tomllib
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch
from fastapi import HTTPException

from app.config.storage import build_upload_path, local_upload_path, read_upload, save_upload
from app.database.session import normalize_database_url
from app.main import get_upload


class VercelDeploymentTests(unittest.TestCase):
    def test_neon_url_is_normalized_for_asyncpg_and_tls(self):
        url, connect_args = normalize_database_url(
            "postgresql://user:pass@ep-example-pooler.neon.tech/clinic?sslmode=require&channel_binding=require"
        )

        self.assertEqual(url.drivername, "postgresql+asyncpg")
        self.assertNotIn("sslmode", url.query)
        self.assertNotIn("channel_binding", url.query)
        self.assertEqual(connect_args, {"ssl": "require"})

    def test_existing_asyncpg_url_is_preserved_without_tls_override(self):
        url, connect_args = normalize_database_url(
            "postgresql+asyncpg://ortho:secret@127.0.0.1:5432/clinic"
        )

        self.assertEqual(url.drivername, "postgresql+asyncpg")
        self.assertEqual(connect_args, {})

    def test_vercel_routes_api_and_uploads_to_backend_before_spa(self):
        repo_root = Path(__file__).resolve().parents[2]
        config = tomllib.loads((repo_root / "vercel.toml").read_text(encoding="utf-8"))
        rewrites = config["rewrites"]

        self.assertEqual(config["services"]["web"]["root"], "./")
        self.assertEqual(config["services"]["api"]["root"], "backend/")
        self.assertEqual(config["services"]["api"]["entrypoint"], "app.main:app")
        self.assertEqual(
            [route["source"] for route in rewrites],
            ["/api/(.*)", "/uploads/(.*)", "/(.*)"],
        )

    def test_upload_paths_are_tenant_scoped_and_local_paths_cannot_escape(self):
        tenant_id = uuid.uuid4()
        upload_path = build_upload_path(tenant_id, "radiology.png")

        self.assertEqual(upload_path, f"{tenant_id}/radiology.png")
        with TemporaryDirectory() as temp_dir:
            resolved = local_upload_path(upload_path, Path(temp_dir))
            self.assertEqual(resolved, Path(temp_dir) / str(tenant_id) / "radiology.png")
            with self.assertRaises(ValueError):
                local_upload_path("../secret.txt", Path(temp_dir))

    def test_upload_delivery_requires_the_requesting_tenants_path(self):
        tenant_id = uuid.uuid4()
        user = SimpleNamespace(tenant_id=tenant_id)
        database = SimpleNamespace(scalar=AsyncMock(return_value=None))

        with patch("app.main.read_upload", new=AsyncMock(return_value=(b"image", "image/png"))) as read:
            response = asyncio.run(get_upload(f"{tenant_id}/xray.png", database, user))
            self.assertEqual(response.body, b"image")
            self.assertEqual(response.headers["cache-control"], "private, no-store")
            read.assert_awaited_once_with(f"{tenant_id}/xray.png")

        with patch("app.main.read_upload", new=AsyncMock()) as read:
            with self.assertRaises(HTTPException) as error:
                asyncio.run(get_upload(f"{uuid.uuid4()}/xray.png", database, user))
            self.assertEqual(error.exception.status_code, 404)
            read.assert_not_awaited()

    def test_upload_delivery_rejects_path_traversal(self):
        tenant_id = uuid.uuid4()
        user = SimpleNamespace(tenant_id=tenant_id)
        database = SimpleNamespace(scalar=AsyncMock(return_value=None))

        with patch("app.main.read_upload", new=AsyncMock()) as read:
            with self.assertRaises(HTTPException) as error:
                asyncio.run(get_upload(f"{tenant_id}/../other/image.png", database, user))
            self.assertEqual(error.exception.status_code, 404)
            read.assert_not_awaited()

    def test_private_blob_upload_uses_supported_vercel_python_sdk(self):
        from vercel.blob import put_blob

        result = SimpleNamespace(pathname="tenant/image.png")
        with patch("app.config.storage.blob_storage_enabled", return_value=True), patch(
            "vercel.blob.put_blob", new=AsyncMock(return_value=result)
        ) as put:
            url = asyncio.run(save_upload("tenant/image.png", b"image", "image/png"))

        self.assertEqual(url, "/uploads/tenant/image.png")
        put.assert_awaited_once_with(
            "tenant/image.png",
            b"image",
            access="private",
            content_type="image/png",
            add_random_suffix=False,
        )
        self.assertTrue(callable(put_blob))

    def test_private_blob_read_uses_supported_vercel_python_sdk(self):
        from vercel.blob import get_blob

        result = SimpleNamespace(body=b"image", metadata=SimpleNamespace(content_type="image/png"))
        with patch("app.config.storage.blob_storage_enabled", return_value=True), patch(
            "vercel.blob.get_blob", new=AsyncMock(return_value=result)
        ) as get:
            content, media_type = asyncio.run(read_upload("tenant/image.png"))

        self.assertEqual(content, b"image")
        self.assertEqual(media_type, "image/png")
        get.assert_awaited_once_with("tenant/image.png", access="private")
        self.assertTrue(callable(get_blob))


if __name__ == "__main__":
    unittest.main()
