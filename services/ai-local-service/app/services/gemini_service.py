import json
import re
from typing import Optional

import httpx

from app.config import settings


class GeminiService:
    def __init__(self):
        self.base_url = "https://generativelanguage.googleapis.com/v1beta/models"

    def status(self) -> dict:
        return {
            "provider": "gemini",
            "model": settings.gemini_model,
            "configured": bool(settings.gemini_api_key),
            "status": "ready" if settings.gemini_api_key else "missing_api_key",
        }

    def _extract_json(self, text: str) -> dict:
        cleaned = text.strip()
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"\s*```$", "", cleaned)
        try:
            return json.loads(cleaned)
        except json.JSONDecodeError:
            match = re.search(r"\{[\s\S]*\}", cleaned)
            if not match:
                raise ValueError("Gemini did không trả JSON hợp lệ.")
            return json.loads(match.group(0))

    async def generate(self, prompt: str, parts: Optional[list] = None) -> dict:
        if not settings.gemini_api_key:
            raise RuntimeError("Chưa cấu hình GEMINI_API_KEY.")

        content_parts = [{"text": prompt}]
        if parts:
            content_parts.extend(parts)

        url = f"{self.base_url}/{settings.gemini_model}:generateContent"
        payload = {
            "contents": [{"role": "user", "parts": content_parts}],
            "generationConfig": {
                "temperature": 0.2,
                "responseMimeType": "application/json",
            },
        }
        async with httpx.AsyncClient(timeout=180.0) as client:
            response = await client.post(
                url,
                params={"key": settings.gemini_api_key},
                json=payload,
            )

        if response.status_code >= 400:
            try:
                detail = response.json().get("error", {}).get("message", response.text)
            except Exception:
                detail = response.text
            raise RuntimeError(f"Gemini API lỗi {response.status_code}: {detail}")

        body = response.json()
        candidates = body.get("candidates") or []
        if not candidates:
            raise RuntimeError("Gemini không trả kết quả.")
        text = "".join(
            part.get("text", "")
            for part in candidates[0].get("content", {}).get("parts", [])
        )
        return self._extract_json(text)


gemini_service = GeminiService()
