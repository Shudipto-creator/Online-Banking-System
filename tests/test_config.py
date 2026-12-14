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
