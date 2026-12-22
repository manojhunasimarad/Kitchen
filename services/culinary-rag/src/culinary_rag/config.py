"""Typed environment-backed settings for the CulinaryRAG service."""

from functools import lru_cache
from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings.

    The service and its first model adapter deliberately bind to loopback only.
    Remote model endpoints require a separate privacy and security review.
    """

    model_config = SettingsConfigDict(
        env_prefix="CULINARY_RAG_",
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_name: str = "CulinaryRAG"
    app_env: Literal["development", "test", "production"] = "development"
    host: Literal["127.0.0.1", "localhost", "::1"] = "127.0.0.1"
    port: int = Field(default=8110, ge=1024, le=65535)
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR"] = "INFO"
    data_dir: Path = Field(default_factory=lambda: Path.home() / ".culinaryrag")

    # Initial local model defaults. Change models without editing application code.
    chat_model: str = "qwen3.5:4b-q4_K_M"
    embedding_model: str = "qwen3-embedding:0.6b"
    ollama_base_url: str = "http://127.0.0.1:11434"
    ollama_timeout_seconds: float = Field(default=120.0, gt=0, le=600)
    ollama_max_retries: int = Field(default=1, ge=0, le=5)
    embedding_batch_size: int = Field(default=16, ge=1, le=256)
    chat_temperature: float = Field(default=0.2, ge=0, le=2)

    @field_validator("ollama_base_url")
    @classmethod
    def validate_local_ollama_url(cls, value: str) -> str:
        """Reject non-loopback endpoints to protect local corpus data."""
        try:
            parsed = urlsplit(value)
            hostname = (parsed.hostname or "").lower()
            _ = parsed.port  # Force validation of malformed port values.
        except ValueError as exc:
            raise ValueError("ollama_base_url must be a valid local HTTP URL.") from exc

        if (
            parsed.scheme != "http"
            or hostname not in {"127.0.0.1", "localhost", "::1"}
            or parsed.username is not None
            or parsed.password is not None
            or parsed.path not in {"", "/"}
            or parsed.query
            or parsed.fragment
        ):
            raise ValueError(
                "ollama_base_url must target the local Ollama service on loopback."
            )
        return value.rstrip("/")

    @property
    def expanded_data_dir(self) -> Path:
        """Return the user data directory with environment variables expanded."""
        return Path(self.data_dir).expanduser()


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return the process-wide settings instance."""
    return Settings()
