from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class AuditLogResponse(BaseModel):
    id: str
    userName: str
    action: str
    entity: str
    entityId: str
    timestamp: datetime
    ipAddress: Optional[str]

