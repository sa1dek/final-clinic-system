import unittest
import uuid
from datetime import datetime, timezone
from types import SimpleNamespace

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api.deps import get_current_user
from app.api.v1.radiology import router
from app.database.session import get_db


class FakeResult:
    def scalars(self):
        return self

    def all(self):
        return []


class FakeDatabase:
    def __init__(self, patient_tenant_id):
        self.patient_tenant_id = patient_tenant_id
        self.added = []

    async def scalar(self, _statement):
        if self.patient_tenant_id != self.current_tenant_id:
            return None
        return SimpleNamespace(id=uuid.uuid4(), tenant_id=self.patient_tenant_id)

    async def execute(self, _statement):
        return FakeResult()

    def add(self, record):
        record.id = uuid.uuid4()
        self.added.append(record)

    async def commit(self):
        return None

    async def refresh(self, record):
        record.created_at = datetime.now(timezone.utc)


def make_client(permissions, database):
    tenant_id = uuid.uuid4()
    database.current_tenant_id = tenant_id
    user = SimpleNamespace(
        id=uuid.uuid4(),
        tenant_id=tenant_id,
        is_super_admin=False,
        role=SimpleNamespace(permissions=permissions),
    )
    app = FastAPI()
    app.include_router(router, prefix="/api/v1/radiology")

    async def override_user():
        return user

    async def override_database():
        yield database

    app.dependency_overrides[get_current_user] = override_user
    app.dependency_overrides[get_db] = override_database
    return TestClient(app), user


class RadiologyPermissionTests(unittest.TestCase):
    def test_view_permission_can_read_patient_radiology(self):
        database = FakeDatabase(patient_tenant_id=uuid.uuid4())
        client, user = make_client(["view_radiology"], database)
        database.patient_tenant_id = user.tenant_id

        response = client.get(f"/api/v1/radiology/patient/{uuid.uuid4()}")

        self.assertEqual(response.status_code, 200)

    def test_view_permission_cannot_upload_radiology(self):
        database = FakeDatabase(patient_tenant_id=uuid.uuid4())
        client, _ = make_client(["view_radiology"], database)

        response = client.post(
            "/api/v1/radiology/",
            data={
                "patient_id": str(uuid.uuid4()),
                "imaging_type": "X-Ray",
                "body_part": "knee",
            },
        )

        self.assertEqual(response.status_code, 403)
        self.assertEqual(database.added, [])

    def test_upload_rejects_patient_from_another_tenant(self):
        other_tenant_id = uuid.uuid4()
        database = FakeDatabase(patient_tenant_id=other_tenant_id)
        client, _ = make_client(["view_radiology", "manage_radiology"], database)

        response = client.post(
            "/api/v1/radiology/",
            data={
                "patient_id": str(uuid.uuid4()),
                "imaging_type": "X-Ray",
                "body_part": "knee",
            },
        )

        self.assertEqual(response.status_code, 404)
        self.assertEqual(database.added, [])


if __name__ == "__main__":
    unittest.main()
