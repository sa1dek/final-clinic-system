from pydantic import BaseModel
from typing import Dict, Any, Optional


class AIAnalysisRequest(BaseModel):
    patient_name: str
    age: Optional[int] = None
    gender: Optional[str] = None
    chief_complaint: str
    symptoms: str
    physical_exam: str
    xray_findings: str = ""
    language: str = "en"  # Add this line


class AIAnalysisResponse(BaseModel):
    sections: Dict[str, str]
    disclaimer: str
