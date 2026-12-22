"""Configuration validation tests."""

from pathlib import Path

import pytest
from pydantic import ValidationError

from culinary_rag.config import Settings


def test_defaults_are_local_and_do_not_require_ollama() -> None:
    settings = Settings(_env_file=None)

    assert settings.host == "127.0.0.1"
    assert settings.port == 8110
    assert settings.expanded_data_dir == Path.home() / ".culinaryrag"


def test_environment_variables_override_defaults(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("CULINARY_RAG_PORT", "8123")
    monkeypatch.setenv("CULINARY_RAG_APP_ENV", "test")

    settings = Settings(_env_file=None)

    assert settings.port == 8123
    assert settings.app_env == "test"


@pytest.mark.parametrize("host", ["0.0.0.0", "192.168.1.10", "10.0.0.5"])
def test_non_loopback_bind_is_rejected(host: str) -> None:
    with pytest.raises(ValidationError):
        Settings(_env_file=None, host=host)
