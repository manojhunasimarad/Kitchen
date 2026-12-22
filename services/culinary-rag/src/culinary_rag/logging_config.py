"""Minimal structured logging that excludes prompts and source content by design."""

import json
import logging
from datetime import datetime, timezone
from typing import Any


class JsonFormatter(logging.Formatter):
    """Emit a small allow-listed set of log fields."""

    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, Any] = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "event": record.getMessage(),
        }
        request_id = getattr(record, "request_id", None)
        if request_id:
            payload["request_id"] = request_id
        exception_type = getattr(record, "exception_type", None)
        if exception_type:
            payload["exception_type"] = exception_type
        return json.dumps(payload, separators=(",", ":"), ensure_ascii=True)


def configure_logging(level: str) -> None:
    """Configure one allow-listed JSON stream handler."""
    root = logging.getLogger()
    root.setLevel(level)
    if not any(getattr(handler, "_culinary_rag_handler", False) for handler in root.handlers):
        handler = logging.StreamHandler()
        handler.setFormatter(JsonFormatter())
        handler._culinary_rag_handler = True  # type: ignore[attr-defined]
        root.addHandler(handler)
