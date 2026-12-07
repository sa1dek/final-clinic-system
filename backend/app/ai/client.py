import httpx
import json
import re
from fastapi import HTTPException
from app.config.settings import settings
from app.ai.prompts import get_ai_prompt
from app.schemas.ai import AIAnalysisRequest, AIAnalysisResponse


async def analyze_case(
    request: AIAnalysisRequest, specialty: str
) -> AIAnalysisResponse:
    if not settings.GROQ_API_KEY:
        raise HTTPException(status_code=500, detail="Groq API key is not configured.")

    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {settings.GROQ_API_KEY}",
        "Content-Type": "application/json",
    }

    age = str(request.age) if request.age is not None else "not provided"
    gender = request.gender or "not provided"
    user_content = f"Patient Info: {request.patient_name}, Age: {age}, Gender: {gender}\nChief Complaint: {request.chief_complaint}\nSymptoms: {request.symptoms}\nPhysical Exam: {request.physical_exam}\nX-Ray/Imaging: {request.xray_findings}"

    payload = {
        "model": "openai/gpt-oss-120b",
        "messages": [
            # Pass the language to the prompt generator
            {"role": "system", "content": get_ai_prompt(specialty, request.language)},
            {"role": "user", "content": user_content},
        ],
        "temperature": 0.1,
        "response_format": {"type": "json_object"},
    }

    async with httpx.AsyncClient(timeout=60.0) as client:
        try:
            response = await client.post(url, headers=headers, json=payload)
            response.raise_for_status()
            data = response.json()
            result_text = data["choices"][0]["message"]["content"]

            result_text = re.sub(r"```json\n?|\n?```", "", result_text).strip()
            parsed_data = json.loads(result_text)
            disclaimer = parsed_data.pop(
                "disclaimer", "AI analysis is for advisory purposes only."
            )

            return AIAnalysisResponse(sections=parsed_data, disclaimer=disclaimer)

        except httpx.HTTPStatusError as e:
            # Replaced emoji with clean text tag
            print(f"\n[ERROR] GROQ API: {e.response.text}\n")
            raise HTTPException(
                status_code=500, detail=f"Groq Error: {e.response.text}"
            )
        except json.JSONDecodeError:
            # Replaced emoji with clean text tag
            print(f"\n[ERROR] JSON PARSE: AI returned invalid format.\n")
            raise HTTPException(status_code=500, detail="AI returned invalid format.")
        except Exception as e:
            # Replaced emoji with clean text tag
            print(f"\n[ERROR] GENERAL: {str(e)}\n")
            raise HTTPException(
                status_code=500, detail="Failed to generate AI analysis."
            )
