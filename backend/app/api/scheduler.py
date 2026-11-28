"""Protected HTTP entry point for low-cost scheduled monitoring."""

from __future__ import annotations

import secrets
from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Header, HTTPException, status
from sqlalchemy import select

from app.core.config import settings
from app.core.database import AsyncSessionLocal
from app.models.website import Website
from app.services.monitor_orchestrator import run_all_checks

router = APIRouter()
MAX_CHECKS_PER_RUN = 3


def _as_utc(value: datetime | None) -> datetime | None:
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


@router.post("/internal/scheduled-checks")
async def run_scheduled_checks(
    authorization: str = Header(default=""),
) -> dict[str, Any]:
    """Run due website checks when called by the configured scheduler secret."""
    expected_secret = settings.MONITORING_CRON_SECRET
    if not expected_secret or not secrets.compare_digest(
        authorization, f"Bearer {expected_secret}"
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid scheduler credentials",
        )
    if settings.MONITORING_MODE != "github_actions":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Scheduled HTTP monitoring is disabled",
        )

    now = datetime.now(timezone.utc)
    async with AsyncSessionLocal() as db:
        websites = list(
            (
                await db.execute(
                    select(Website)
                    .where(Website.is_active.is_(True))
                    .order_by(Website.last_check_at.asc().nullsfirst())
                    .limit(500)
                )
            )
            .scalars()
            .all()
        )

    due_ids: list[UUID] = []
    for website in websites:
        interval = max(int(website.check_interval_seconds or 300), 30)
        last_checked = _as_utc(website.last_check_at)
        if last_checked is None or (now - last_checked).total_seconds() >= interval:
            due_ids.append(website.id)
        if len(due_ids) >= MAX_CHECKS_PER_RUN:
            break

    completed = 0
    failures: list[str] = []
    for website_id in due_ids:
        try:
            async with AsyncSessionLocal() as db:
                await run_all_checks(website_id, db)
            completed += 1
        except Exception as exc:
            failures.append(f"{website_id}: {type(exc).__name__}")

    return {
        "scanned_count": len(websites),
        "due_count": len(due_ids),
        "completed_count": completed,
        "failure_count": len(failures),
        "failures": failures,
        "ran_at": now.isoformat(),
    }
