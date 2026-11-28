"""FastAPI application entry point for the WebGuardian backend."""

import importlib
import importlib.util
import logging
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import settings
from app.core.database import engine

logger = logging.getLogger(__name__)


def _register_api_routers(application: FastAPI) -> None:
    """Discover and mount API routers under /api if router modules exist."""
    api_package_spec = importlib.util.find_spec("app.api")
    if api_package_spec is None:
        logger.info("No app.api package found; skipping dynamic router registration.")
        return

    api_module = importlib.import_module("app.api")
    package_router = getattr(api_module, "api_router", None) or getattr(
        api_module, "router", None
    )
    if isinstance(package_router, APIRouter):
        application.include_router(package_router, prefix="/api")
        return

    router_modules = (
        ("app.api.auth", "/api/auth", ["Authentication"]),
        ("app.api.users", "/api/users", ["Users"]),
        ("app.api.websites", "/api/websites", ["Websites"]),
        ("app.api.monitoring", "/api/monitoring", ["Monitoring"]),
        ("app.api.notifications", "/api/notifications", ["Notifications"]),
        ("app.api.alerts", "/api/alerts", ["Alerts"]),
        ("app.api.scheduler", "/api", ["Scheduler"]),
    )
    for module_path, prefix, tags in router_modules:
        if importlib.util.find_spec(module_path) is None:
            continue
        module = importlib.import_module(module_path)
        router = getattr(module, "router", None)
        if isinstance(router, APIRouter):
            application.include_router(router, prefix=prefix, tags=tags)


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None, None]:
    """Verify database connectivity on startup and dispose engine on shutdown."""
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
        logger.info("Database connection verified on startup.")
    except SQLAlchemyError as exc:
        logger.error("Startup database connectivity check failed: %s", exc)
    yield
    await engine.dispose()
    logger.info("Database engine disposed on shutdown.")


app = FastAPI(
    title=settings.APP_NAME,
    description=(
        "WebGuardian website monitoring SaaS backend for uptime, SSL, DNS, "
        "content change detection, and alerting."
    ),
    version=settings.APP_VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_register_api_routers(app)


@app.get("/api/health", tags=["Health"])
async def health_check() -> dict[str, Any]:
    """Return service health and database connectivity status."""
    db_status = "connected"
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
    except SQLAlchemyError:
        db_status = "disconnected"

    return {
        "status": "ok" if db_status == "connected" else "degraded",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "database": db_status,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
