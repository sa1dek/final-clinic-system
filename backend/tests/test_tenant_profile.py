import unittest
import uuid
from types import SimpleNamespace

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api.deps import get_current_user
from app.api.v1.tenants import router
from app.database.session import get_db


class FakeResult:
    def __init__(self, value):
        self.value = value

    def scalar_one_or_none(self):
        return self.value


class FakeDatabase:
    def __init__(self, tenant):
        self.tenant = tenant
        self.committed = False

    async def execute(self, _statement):
        return FakeResult(self.tenant)

    async def commit(self):
        self.committed = True

    async def refresh(self, _record):
        return None


class TenantProfileTests(unittest.TestCase):
    def test_profile_update_saves_account_holder_name(self):
        tenant_id = uuid.uuid4()
        tenant = SimpleNamespace(
            id=tenant_id, name="Clinic", subdomain="clinic", specialty="orthopedics",
            plan="trial", settings={},
        )
        user = SimpleNamespace(id=uuid.uuid4(), tenant_id=tenant_id, full_name="Old Name", is_super_admin=False, role=SimpleNamespace(permissions=["manage_settings"]))
        database = FakeDatabase(tenant)
        app = FastAPI()
        app.include_router(router, prefix="/api/v1/tenants")

        async def override_user():
            return user

        async def override_database():
            yield database

        app.dependency_overrides[get_current_user] = override_user
        app.dependency_overrides[get_db] = override_database

        response = TestClient(app).patch(
            "/api/v1/tenants/profile", json={"owner_name": "New Name"}
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(user.full_name, "New Name")
        self.assertTrue(database.committed)

    def test_empty_account_holder_name_is_rejected(self):
        from app.schemas.tenant import TenantSettingsUpdate
        from pydantic import ValidationError

        with self.assertRaises(ValidationError):
            TenantSettingsUpdate(owner_name="   ")


if __name__ == "__main__":
    unittest.main()
