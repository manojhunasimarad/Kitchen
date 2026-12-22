"""Command-line entry point for the local API."""

import uvicorn

from culinary_rag.config import get_settings


def run() -> None:
    """Start the API on the configured loopback address."""
    settings = get_settings()
    uvicorn.run(
        "culinary_rag.app:app",
        host=settings.host,
        port=settings.port,
        log_config=None,
    )


if __name__ == "__main__":
    run()
