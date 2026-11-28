"""Monitoring analytics, check history, SSL, DNS, content, and uptime routes."""

from __future__ import annotations

import math
from datetime import datetime, timedelta, timezone
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_active_user
from app.core.database import get_db
from app.models.monitoring import (
    CheckStatus,
    CheckType,
    ContentSnapshot,
    DNSRecord,
    MonitoringCheck,
    SSLCertificate,
)
from app.models.user import User
from app.models.website import Website
from app.schemas.monitoring import (
    ContentSnapshotResponse,
    DashboardMonitoringOverview,
    DNSRecordResponse,
    MonitoringHistory,
    MonitoringOverview,
    SSLCertificateResponse,
)

# Prefix /api/monitoring is applied by app.main._register_api_routers
router = APIRouter()

PERIOD_DELTAS: dict[str, timedelta] = {
    "24h": timedelta(hours=24),
    "7d": timedelta(days=7),
    "30d": timedelta(days=30),
    "90d": timedelta(days=90),
}


async def _get_owned_website(
    website_id: UUID,
    user_id: UUID,
    db: AsyncSession,
) -> Website:
    result = await db.execute(
        select(Website).where(Website.id == website_id, Website.user_id == user_id)
    )
    website = result.scalars().first()
    if website is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Website not found",
        )
    return website


async def _compute_uptime_stats(
    db: AsyncSession,
    website_id: UUID,
    since: datetime | None = None,
) -> dict[str, Any]:
    conditions: list[Any] = [
        MonitoringCheck.website_id == website_id,
        MonitoringCheck.check_type == CheckType.HTTP,
    ]
    if since is not None:
        conditions.append(MonitoringCheck.checked_at >= since)

    checks = list((await db.execute(select(MonitoringCheck).where(*conditions))).scalars().all())
    total = len(checks)
    if total == 0:
        return {
            "uptime_percentage": 100.0,
            "total_checks": 0,
            "successful_checks": 0,
            "failed_checks": 0,
            "warning_checks": 0,
            "avg_response_time_ms": None,
            "min_response_time_ms": None,
            "max_response_time_ms": None,
        }

    successful = sum(1 for c in checks if c.status == CheckStatus.SUCCESS)
    warning = sum(1 for c in checks if c.status == CheckStatus.WARNING)
    failed = sum(1 for c in checks if c.status == CheckStatus.FAILURE)
    up_count = successful + warning

    response_times = [
        float(c.response_time_ms)
        for c in checks
        if c.response_time_ms is not None
    ]

    return {
        "uptime_percentage": round((up_count / total) * 100.0, 2),
        "total_checks": total,
        "successful_checks": successful,
        "failed_checks": failed,
        "warning_checks": warning,
        "avg_response_time_ms": (
            round(sum(response_times) / len(response_times), 2) if response_times else None
        ),
        "min_response_time_ms": round(min(response_times), 2) if response_times else None,
        "max_response_time_ms": round(max(response_times), 2) if response_times else None,
    }


@router.get("/overview", response_model=DashboardMonitoringOverview)
async def get_dashboard_monitoring_overview(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> dict[str, Any]:
    """Return aggregate monitoring data for the signed-in user's websites."""
    websites = list(
        (
            await db.execute(
                select(Website).where(Website.user_id == current_user.id)
            )
        )
        .scalars()
        .all()
    )
    website_ids = [website.id for website in websites]
    counts = {
        "up": sum(website.status.value == "up" for website in websites),
        "down": sum(website.status.value == "down" for website in websites),
        "degraded": sum(website.status.value == "degraded" for website in websites),
    }

    avg_response_time = 0.0
    recent_checks: list[dict[str, Any]] = []
    if website_ids:
        since = datetime.now(timezone.utc) - timedelta(hours=24)
        avg = await db.execute(
            select(func.avg(MonitoringCheck.response_time_ms)).where(
                MonitoringCheck.website_id.in_(website_ids),
                MonitoringCheck.check_type == CheckType.HTTP,
                MonitoringCheck.checked_at >= since,
                MonitoringCheck.response_time_ms.is_not(None),
            )
        )
        avg_response_time = round(float(avg.scalar() or 0.0), 2)

        rows = (
            await db.execute(
                select(MonitoringCheck, Website)
                .join(Website, Website.id == MonitoringCheck.website_id)
                .where(
                    Website.user_id == current_user.id,
                    MonitoringCheck.website_id.in_(website_ids),
                )
                .order_by(desc(MonitoringCheck.checked_at))
                .limit(10)
            )
        ).all()
        recent_checks = [
            {
                "id": str(check.id),
                "website_id": str(check.website_id),
                "websiteId": str(check.website_id),
                "websiteName": website.name,
                "websiteUrl": website.url,
                "check_type": check.check_type.value,
                "type": check.check_type.value,
                "status": check.status.value,
                "status_code": check.status_code,
                "statusCode": check.status_code,
                "response_time_ms": check.response_time_ms,
                "responseTime": check.response_time_ms,
                "checked_at": check.checked_at.isoformat(),
                "checkedAt": check.checked_at.isoformat(),
            }
            for check, website in rows
        ]

    return {
        "totalWebsites": len(websites),
        "websitesUp": counts["up"],
        "websitesDown": counts["down"],
        "websitesDegraded": counts["degraded"],
        "avgResponseTime": avg_response_time,
        "recentChecks": recent_checks,
        # Historical comparison data is not currently stored as dashboard snapshots.
        "totalChange": None,
        "upChange": None,
        "downChange": None,
        "responseTimeChange": None,
    }


@router.get("/{website_id}/overview", response_model=MonitoringOverview)
async def get_monitoring_overview(
    website_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> dict[str, Any]:
    """Return an aggregated monitoring overview for a website."""
    website = await _get_owned_website(website_id, current_user.id, db)
    now = datetime.now(timezone.utc)

    stats_24h = await _compute_uptime_stats(db, website.id, now - timedelta(hours=24))

    latest_ssl = (
        await db.execute(
            select(SSLCertificate)
            .where(SSLCertificate.website_id == website.id)
            .order_by(desc(SSLCertificate.checked_at))
            .limit(1)
        )
    ).scalars().first()

    latest_checks: list[MonitoringCheck] = []
    for ctype in CheckType:
        latest = (
            await db.execute(
                select(MonitoringCheck)
                .where(
                    MonitoringCheck.website_id == website.id,
                    MonitoringCheck.check_type == ctype,
                )
                .order_by(desc(MonitoringCheck.checked_at))
                .limit(1)
            )
        ).scalars().first()
        if latest is not None:
            latest_checks.append(latest)

    return {
        "website_id": website.id,
        "status": website.status,
        "uptime_percentage": stats_24h["uptime_percentage"],
        "avg_response_time_ms": stats_24h["avg_response_time_ms"],
        "total_checks": stats_24h["total_checks"],
        "successful_checks": stats_24h["successful_checks"],
        "failed_checks": stats_24h["failed_checks"],
        "warning_checks": stats_24h["warning_checks"],
        "last_checked_at": website.last_check_at,
        "ssl_certificate": latest_ssl,
        "latest_checks": latest_checks,
    }


@router.get("/{website_id}/checks", response_model=MonitoringHistory)
async def get_monitoring_checks(
    website_id: UUID,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
    check_type: CheckType | None = Query(None),
    status_filter: CheckStatus | None = Query(None, alias="status"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> dict[str, Any]:
    """Return paginated monitoring check history, optionally filtered by check type or status."""
    website = await _get_owned_website(website_id, current_user.id, db)

    conditions: list[Any] = [MonitoringCheck.website_id == website.id]
    if check_type is not None:
        conditions.append(MonitoringCheck.check_type == check_type)
    if status_filter is not None:
        conditions.append(MonitoringCheck.status == status_filter)

    total = int(
        (
            await db.execute(
                select(func.count()).select_from(MonitoringCheck).where(*conditions)
            )
        ).scalar()
        or 0
    )

    offset = (page - 1) * page_size
    checks = list(
        (
            await db.execute(
                select(MonitoringCheck)
                .where(*conditions)
                .order_by(desc(MonitoringCheck.checked_at))
                .offset(offset)
                .limit(page_size)
            )
        )
        .scalars()
        .all()
    )

    pages = math.ceil(total / page_size) if total > 0 else 0
    return {
        "items": checks,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": pages,
    }


@router.get("/{website_id}/ssl", response_model=SSLCertificateResponse | None)
async def get_ssl_info(
    website_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> SSLCertificate | None:
    """Return the latest SSL certificate inspection for a website."""
    website = await _get_owned_website(website_id, current_user.id, db)

    stmt = (
        select(SSLCertificate)
        .where(SSLCertificate.website_id == website.id)
        .order_by(desc(SSLCertificate.checked_at))
        .limit(1)
    )
    return (await db.execute(stmt)).scalars().first()


@router.get("/{website_id}/dns", response_model=list[DNSRecordResponse])
async def get_dns_records(
    website_id: UUID,
    record_type: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> list[DNSRecord]:
    """Return the latest DNS records snapshot for a website."""
    website = await _get_owned_website(website_id, current_user.id, db)

    latest_ts = (
        await db.execute(
            select(func.max(DNSRecord.checked_at)).where(
                DNSRecord.website_id == website.id
            )
        )
    ).scalar()

    if latest_ts is None:
        return []

    conditions: list[Any] = [
        DNSRecord.website_id == website.id,
        DNSRecord.checked_at == latest_ts,
    ]
    if record_type:
        conditions.append(DNSRecord.record_type == record_type.upper().strip())

    return list(
        (
            await db.execute(
                select(DNSRecord)
                .where(*conditions)
                .order_by(DNSRecord.record_type.asc(), DNSRecord.value.asc())
            )
        )
        .scalars()
        .all()
    )


@router.get("/{website_id}/content", response_model=list[ContentSnapshotResponse])
async def get_content_history(
    website_id: UUID,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    changes_only: bool = Query(False),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> list[ContentSnapshot]:
    """Return content snapshot history for a website."""
    website = await _get_owned_website(website_id, current_user.id, db)

    conditions: list[Any] = [ContentSnapshot.website_id == website.id]
    if changes_only:
        conditions.append(ContentSnapshot.changes_detected.is_(True))

    return list(
        (
            await db.execute(
                select(ContentSnapshot)
                .where(*conditions)
                .order_by(desc(ContentSnapshot.checked_at))
                .offset(skip)
                .limit(limit)
            )
        )
        .scalars()
        .all()
    )


@router.get("/{website_id}/uptime")
async def get_uptime_stats(
    website_id: UUID,
    period: str = Query("7d", pattern="^(24h|7d|30d|90d)$"),
    days: int | None = Query(None, ge=1, le=365),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> dict[str, Any]:
    """Calculate uptime percentage and response latency statistics over a time period."""
    website = await _get_owned_website(website_id, current_user.id, db)

    now = datetime.now(timezone.utc)
    delta = timedelta(days=days) if days is not None else PERIOD_DELTAS[period]
    since = now - delta

    stats = await _compute_uptime_stats(db, website.id, since)
    return {
        "website_id": str(website.id),
        "period": f"{days}d" if days is not None else period,
        "start_time": since.isoformat(),
        "end_time": now.isoformat(),
        **stats,
    }
