from typing import Any, Optional
from fastapi.responses import JSONResponse


class AiPresenterView:
    """MVC View layer formatting all AI Local Service HTTP responses consistently."""

    @staticmethod
    def ok(data: Any, meta: Optional[dict] = None, status_code: int = 200) -> JSONResponse:
        return JSONResponse(
            status_code=status_code,
            content={
                "success": True,
                "service": "gemini-ai-service",
                "data": data,
                "meta": meta or {},
            },
        )

    @staticmethod
    def error(message: str, status_code: int = 400, details: Optional[dict] = None) -> JSONResponse:
        return JSONResponse(
            status_code=status_code,
            content={
                "success": False,
                "service": "gemini-ai-service",
                "error": message,
                "details": details or {},
            },
        )
