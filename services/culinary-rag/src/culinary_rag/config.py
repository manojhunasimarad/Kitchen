"""Typed environment-backed settings for the CulinaryRAG service."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings.

    The first service release deliberately binds to loopback only. Remote exposure
    requires a separate security and privacy review rather than a casual env override.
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

    @property
    def expanded_data_dir(self) -> Path:
        """Return the user data directory with environment variables expanded."""
        return Path(self.data_dir).expanduser()


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return the process-wide settings instance."""
    return Settings()
