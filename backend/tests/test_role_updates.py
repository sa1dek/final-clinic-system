import unittest
import uuid
from types import SimpleNamespace

from fastapi import FastAPI
from fastapi.testclient import TestClient
from app.schemas.role import RoleUpdate
from app.api.deps import get_current_user
from app.api.v1.roles import router
from app.database.session import get_db


class RoleUpdateSchemaTests(unittest.TestCase):
    def test_role_update_can_replace_name_description_and_permissions(self):
        update = RoleUpdate(
            name="Nurse",
            description="Clinic nurse",
            permissions=["view_patients", "view_visits"],
        )
        self.assertEqual(update.name, "Nurse")
        self.assertEqual(update.permissions, ["view_patients", "view_visits"])

    def test_role_update_keeps_unset_fields_unmodified(self):
        update = RoleUpdate(permissions=["view_patients"])
        self.assertEqual(update.model_dump(exclude_unset=True), {"permissions": ["view_patients"]})

    def test_role_update_rejects_blank_role_name(self):
        from pydantic import ValidationError
        with self.assertRaises(ValidationError):
            RoleUpdate(name="   ")


class FakeResult:
    def __init__(self, scalar=None, rows=None):
        self.scalar = scalar
        self.rows = rows or []

    def scalar_one_or_none(self):
        return self.scalar

    def scalars(self):
        return self

    def all(self):
        return self.rows


class FakeDatabase:
    def __init__(self, results):
        self.results = list(results)
        self.committed = False

    async def execute(self, _statement):
        return self.results.pop(0)

    async def commit(self):
        self.committed = True

    async def refresh(self, _record):
        return None


class RoleUpdateApiTests(unittest.TestCase):
    def make_client(self, role, db):
        tenant_id = role.tenant_id
        user = SimpleNamespace(
            id=uuid.uuid4(), tenant_id=tenant_id, is_super_admin=False,
            role=SimpleNamespace(permissions=["manage_roles"]),
        )
        app = FastAPI()
        app.include_router(router, prefix="/api/v1/roles")

        async def override_user():
            return user

        async def override_db():
            yield db

        app.dependency_overrides[get_current_user] = override_user
        app.dependency_overrides[get_db] = override_db
        return TestClient(app)

    def test_cannot_remove_manage_roles_from_the_last_manager_role(self):
        role = SimpleNamespace(
            id=uuid.uuid4(), tenant_id=uuid.uuid4(), name="Owner", description=None,
            permissions=["*"], is_system=True,
        )
        db = FakeDatabase([FakeResult(scalar=role), FakeResult(rows=[role])])
        response = self.make_client(role, db).patch(
            f"/api/v1/roles/{role.id}",
            json={"permissions": ["view_patients"]},
        )
        self.assertEqual(response.status_code, 409)
        self.assertFalse(db.committed)


if __name__ == "__main__":
    unittest.main()
