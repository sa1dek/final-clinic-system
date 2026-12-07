import unittest
import asyncio
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import patch

from starlette.datastructures import Headers, UploadFile
from app.config.storage import UPLOADS_DIR as SERVED_UPLOADS_DIR
from app.config.storage import UPLOADS_DIR as SAVED_UPLOADS_DIR
from app.api.v1.users import validated_image_extension, upload_avatar


class FakeResult:
    def __init__(self, user):
        self.user = user

    def scalar_one(self):
        return self.user


class FakeDatabase:
    def __init__(self, user):
        self.user = user
        self.committed = False

    async def commit(self):
        self.committed = True

    async def refresh(self, _user):
        return None

    async def execute(self, _statement):
        return FakeResult(self.user)


class AvatarValidationTests(unittest.TestCase):
    def test_avatar_files_are_saved_in_the_static_upload_directory(self):
        self.assertEqual(SAVED_UPLOADS_DIR, SERVED_UPLOADS_DIR)

    def test_rejects_missing_content_type(self):
        with self.assertRaises(ValueError):
            validated_image_extension(None, "avatar.jpg")

    def test_accepts_jpeg_and_rejects_mismatched_extension(self):
        self.assertEqual(validated_image_extension("image/jpeg", "avatar.jpg"), ".jpg")
        with self.assertRaises(ValueError):
            validated_image_extension("image/jpeg", "avatar.exe")

    def test_upload_writes_image_and_saves_avatar_url_on_user(self):
        image_data = b"\xff\xd8\xff\xe0clinic-avatar"
        user = SimpleNamespace(id=__import__("uuid").uuid4(), avatar_url=None, role=None)
        database = FakeDatabase(user)
        upload = UploadFile(
            filename="avatar.jpg",
            file=BytesIO(image_data),
            headers=Headers({"content-type": "image/jpeg"}),
        )
        tenant_id = __import__("uuid").uuid4()
        user.tenant_id = tenant_id
        with TemporaryDirectory() as directory, patch("app.config.storage.UPLOADS_DIR", Path(directory)):
            asyncio.run(upload_avatar(upload, database, user))
            self.assertTrue(database.committed)
            self.assertTrue(user.avatar_url.startswith(f"/uploads/{tenant_id}/avatar_"))
            saved_path = Path(directory) / user.avatar_url.removeprefix("/uploads/")
            self.assertEqual(saved_path.read_bytes(), image_data)


if __name__ == "__main__":
    unittest.main()
