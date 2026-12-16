"""One documented, non-leaking error format with stable codes (constitution IX)."""

from __future__ import annotations

import logging
import uuid
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

logger = logging.getLogger("kyc_api")


class ApiError(Exception):
    """An error with a stable code that maps to a documented HTTP response."""

    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
        details: list[dict[str, Any]] | None = None,
        headers: dict[str, str] | None = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.details = details or []
        self.headers = headers


def unauthorized() -> ApiError:
    return ApiError(
        401,
        "UNAUTHORIZED",
        "Valid credentials are required.",
        headers={"WWW-Authenticate": "Bearer"},
    )


def forbidden() -> ApiError:
    return ApiError(403, "FORBIDDEN", "You do not have permission to perform this action.")


def not_found(resource: str = "Resource") -> ApiError:
    return ApiError(404, "NOT_FOUND", f"{resource} not found.")


def validation_error(details: list[dict[str, Any]]) -> ApiError:
    return ApiError(422, "VALIDATION_ERROR", "The request is invalid.", details)


def _request_id(request: Request) -> str:
    rid = getattr(request.state, "request_id", None)
    return rid if isinstance(rid, str) else str(uuid.uuid4())


def error_body(request: Request, code: str, message: str, details: list[Any]) -> dict[str, Any]:
    return {
        "error": {
            "code": code,
            "message": message,
            "details": details,
            "request_id": _request_id(request),
        }
    }


def _field_path(loc: tuple[Any, ...] | list[Any]) -> str:
    parts = [str(p) for p in loc if p not in ("body", "query", "path", "header")]
    return ".".join(parts) or "request"


def install_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(ApiError)
    async def _api_error(request: Request, exc: ApiError) -> JSONResponse:
        return JSONResponse(
            error_body(request, exc.code, exc.message, exc.details),
            status_code=exc.status_code,
            headers=exc.headers,
        )

    @app.exception_handler(RequestValidationError)
    async def _validation(request: Request, exc: RequestValidationError) -> JSONResponse:
        # Never echo submitted values back: they may contain PII.
        details = [
            {"field": _field_path(err.get("loc", ())), "issue": str(err.get("msg", "invalid"))}
            for err in exc.errors()
        ]
        return JSONResponse(
            error_body(request, "VALIDATION_ERROR", "The request is invalid.", details),
            status_code=422,
        )

    @app.exception_handler(StarletteHTTPException)
    async def _http(request: Request, exc: StarletteHTTPException) -> JSONResponse:
        codes = {
            401: "UNAUTHORIZED",
            403: "FORBIDDEN",
            404: "NOT_FOUND",
            405: "METHOD_NOT_ALLOWED",
            413: "PAYLOAD_TOO_LARGE",
            415: "UNSUPPORTED_MEDIA_TYPE",
        }
        code = codes.get(exc.status_code, "HTTP_ERROR")
        message = {
            401: "Valid credentials are required.",
            403: "You do not have permission to perform this action.",
            404: "Resource not found.",
            405: "Method not allowed.",
        }.get(exc.status_code, "The request could not be processed.")
        return JSONResponse(
            error_body(request, code, message, []),
            status_code=exc.status_code,
            headers=getattr(exc, "headers", None),
        )

    @app.exception_handler(Exception)
    async def _unhandled(request: Request, exc: Exception) -> JSONResponse:
        # Log the exception type only; messages can contain PII.
        logger.error("unhandled error type=%s request_id=%s", type(exc).__name__,
                     _request_id(request))
        return JSONResponse(
            error_body(request, "INTERNAL_ERROR", "An internal error occurred.", []),
            status_code=500,
        )
