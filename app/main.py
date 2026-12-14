"""FINN FastAPI application entry point."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from app.config import get_settings
from app.database import engine
from app.routers import auth, banking, admin, verification

settings = get_settings()
app = FastAPI(
    title="FINN Online Banking API",
    version="1.0.0",
    description="Educational online banking system. Synthetic data only, not a live banking service.",
    docs_url="/docs" if settings.app_env != "production" else None,
    redoc_url=None,
    openapi_url="/openapi.json" if settings.app_env != "production" else None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type", "Idempotency-Key"],
)

app.include_router(auth.router)
app.include_router(banking.router)
app.include_router(admin.router)
app.include_router(verification.router)


@app.get("/health", tags=["system"])
def health():
    """Readiness check includes a lightweight database connectivity probe."""
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return {"status": "ok", "service": "FINN API", "database": "postgresql"}


@app.get("/")
def root():
    return {"name": "FINN", "message": "Online Banking API", "docs": "/docs"}
