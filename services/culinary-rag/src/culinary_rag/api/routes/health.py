"""Operational health endpoints."""

from fastapi import APIRouter

from culinary_rag import __version__

router = APIRouter(tags=["operations"])


@router.get("/health", summary="Liveness probe")
def health() -> dict[str, str]:
    """Report that the API process is responding."""
    return {"status": "ok", "service": "culinary-rag", "version": __version__}


@router.get("/ready", summary="Readiness probe")
def readiness() -> dict[str, str]:
    """Report readiness of the API-only foundation.

    Persistent stores and model providers are intentionally not initialized in P1.
    Their readiness checks will be added when those components are implemented.
    """
    return {"status": "ready", "api": "ready", "stores": "not_configured"}
