import pytest
from pydantic import ValidationError
from app.config import Settings


def test_sqlite_database_url_is_rejected():
    with pytest.raises(ValidationError):
        Settings(_env_file=None, database_url="sqlite:///./finn.db")


def test_postgresql_driver_is_accepted():
    settings = Settings(
        _env_file=None,
        database_url="postgresql+psycopg://finn:password@localhost:5432/finn",
    )
    assert settings.database_url.startswith("postgresql+psycopg://")


def test_production_rejects_development_secret():
    with pytest.raises(ValidationError):
        Settings(
            _env_file=None,
            app_env="production",
            secret_key="development-only-change-this-secret-key",
            database_url="postgresql+psycopg://finn:password@localhost:5432/finn",
        )


def test_production_requires_firebase_and_https_frontend():
    with pytest.raises(ValidationError):
        Settings(
            _env_file=None,
            app_env="production",
            secret_key="a-random-production-secret-with-more-than-thirty-two-characters",
            database_url="postgresql+psycopg://finn:secure-password@db.example.com:5432/finn",
            firebase_project_id="finn-production",
            frontend_url="http://app.example.com",
            cors_origins="https://app.example.com",
        )


def test_production_rejects_http_cors_origin():
    with pytest.raises(ValidationError):
        Settings(
            _env_file=None,
            app_env="production",
            secret_key="a-random-production-secret-with-more-than-thirty-two-characters",
            database_url="postgresql+psycopg://finn:secure-password@db.example.com:5432/finn",
            firebase_project_id="finn-production",
            frontend_url="https://app.example.com",
            cors_origins="https://app.example.com,http://localhost:5173",
        )


def test_production_rejects_example_secret():
    with pytest.raises(ValidationError):
        Settings(
            _env_file=None,
            app_env="production",
            secret_key="replace-with-at-least-32-random-bytes",
            database_url="postgresql+psycopg://finn:secure-password@db.example.com:5432/finn",
            firebase_project_id="finn-production",
            frontend_url="https://app.example.com",
            cors_origins="https://app.example.com",
        )
