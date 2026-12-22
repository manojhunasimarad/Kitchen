"""FastAPI application factory."""

import logging
from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from culinary_rag import __version__
from culinary_rag.api.routes.health import router as health_router
from culinary_rag.config import Settings, get_settings
from culinary_rag.logging_config import configure_logging

logger = logging.getLogger("culinary_rag")


def create_app(settings: Settings | None = None) -> FastAPI:
    """Create the API app; settings can be injected for deterministic tests."""
    runtime = settings or get_settings()
    configure_logging(runtime.log_level)

    application = FastAPI(
        title=runtime.app_name,
        version=__version__,
        description="Local-first, evidence-grounded cooking intelligence.",
        docs_url="/docs" if runtime.app_env != "production" else None,
        redoc_url=None,
    )
    application.state.settings = runtime
    application.include_router(health_router)

    @application.middleware("http")
    async def request_id_middleware(request: Request, call_next):
        request_id = uuid4().hex
        request.state.request_id = request_id
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        return response

    @application.exception_handler(Exception)
    async def sanitized_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        request_id = getattr(request.state, "request_id", "unavailable")
        logger.error(
            "unhandled_request_exception",
            extra={"request_id": request_id, "exception_type": type(exc).__name__},
        )
        return JSONResponse(
            status_code=500,
            content={
                "error": {
                    "code": "internal_error",
                    "message": "An unexpected error occurred.",
                    "request_id": request_id,
                }
            },
            headers={"X-Request-ID": request_id},
        )

    return application


app = create_app()
