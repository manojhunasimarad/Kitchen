"""API smoke tests."""

from fastapi.testclient import TestClient

from culinary_rag.app import create_app
from culinary_rag.config import Settings


def make_client() -> TestClient:
    settings = Settings(_env_file=None, app_env="test")
    return TestClient(create_app(settings))


def test_health_endpoint_returns_version_and_request_id() -> None:
    response = make_client().get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["service"] == "culinary-rag"
    assert response.headers["x-request-id"]


def test_readiness_endpoint_is_explicit_about_unconfigured_stores() -> None:
    response = make_client().get("/ready")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ready",
        "api": "ready",
        "stores": "not_configured",
    }
