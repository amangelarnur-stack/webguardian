"""Monitoring orchestrator that coordinates checks, persistence, and alerting."""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any
from urllib.parse import urlparse
from uuid import UUID

from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.monitoring import (
    CheckStatus,
    CheckType,
    ContentSnapshot,
    DNSRecord,
    MonitoringCheck,
    SSLCertificate,
)
from app.models.notification import (
    AlertRule,
    AlertType,
    Notification,
    NotificationSeverity,
)
from app.models.website import Website, WebsiteStatus
from app.services.content_checker import check_content
from app.services.dns_checker import check_dns
from app.services.http_checker import check_http
from app.services.ssl_checker import check_ssl

logger = logging.getLogger(__name__)

VALID_CHECK_TYPES = ("http", "ssl", "dns", "content")


def _enqueue_notification_task(notification_id: UUID) -> None:
    """Best-effort dispatch of the Celery notification worker task."""
    try:
        from app.workers.tasks import send_notification

        send_notification.delay(str(notification_id))
    except Exception as exc:
        logger.warning(
            "Could not enqueue Celery notification task for %s: %s",
            notification_id,
            exc,
        )


async def _create_notification(
    db: AsyncSession,
    website: Website,
    rule: AlertRule | None,
    title: str,
    message: str,
    severity: NotificationSeverity = NotificationSeverity.WARNING,
) -> Notification:
    """Persist a Notification record."""
    notification = Notification(
        user_id=website.user_id,
        website_id=website.id,
        alert_rule_id=rule.id if rule else None,
        title=title[:255],
        message=message,
        severity=severity,
        is_read=False,
    )
    db.add(notification)
    await db.flush()
    return notification


async def _get_active_rules(db: AsyncSession, website_id: UUID) -> list[AlertRule]:
    """Fetch all enabled alert rules for a website."""
    stmt = select(AlertRule).where(
        AlertRule.website_id == website_id,
        AlertRule.is_enabled.is_(True),
    )
    result = await db.execute(stmt)
    return list(result.scalars().all())


async def _evaluate_alerts(
    db: AsyncSession,
    website: Website,
    results: dict[str, Any],
    previous_status: WebsiteStatus | None = None,
) -> list[UUID]:
    """Evaluate website alert rules against latest check results and create notifications."""
    rules = await _get_active_rules(db, website.id)
    created_ids: list[UUID] = []

    http_res = results.get("http")
    ssl_res = results.get("ssl")
    dns_res = results.get("dns")
    content_res = results.get("content")

    has_downtime_rule = False

    for rule in rules:
        alert_type = rule.alert_type
        threshold = rule.threshold_value

        triggered_title: str | None = None
        triggered_message: str | None = None
        severity = NotificationSeverity.WARNING

        if alert_type == AlertType.DOWNTIME:
            has_downtime_rule = True
            if (
                http_res
                and not http_res.get("is_up", True)
                and previous_status != WebsiteStatus.DOWN
            ):
                severity = NotificationSeverity.CRITICAL
                triggered_title = f"{website.name} is DOWN"
                triggered_message = (
                    f"HTTP check failed for {website.url}: "
                    f"{http_res.get('error_message') or 'Unreachable'}"
                )

        elif alert_type == AlertType.STATUS_CODE:
            if http_res and http_res.get("status_code") is not None:
                expected_or_max = int(threshold) if threshold is not None else 399
                status_code = int(http_res["status_code"])
                if status_code > expected_or_max or (
                    threshold is not None and threshold >= 100 and status_code == int(threshold)
                ):
                    severity = NotificationSeverity.WARNING
                    triggered_title = f"Unexpected HTTP status {status_code} on {website.name}"
                    triggered_message = (
                        f"HTTP check for {website.url} returned status {status_code}."
                    )

        elif alert_type == AlertType.RESPONSE_TIME:
            max_ms = float(threshold) if threshold is not None else 3000.0
            resp_ms = http_res.get("response_time_ms") if http_res else None
            if http_res and http_res.get("is_up") and resp_ms is not None and resp_ms > max_ms:
                severity = NotificationSeverity.WARNING
                triggered_title = f"Slow response on {website.name}"
                triggered_message = (
                    f"Response time {resp_ms:.0f}ms exceeded threshold of {max_ms:.0f}ms "
                    f"for {website.url}."
                )

        elif alert_type == AlertType.SSL_EXPIRY and ssl_res:
            days_threshold = int(threshold) if threshold is not None else 14
            days_left = ssl_res.get("days_until_expiry")
            if not ssl_res.get("is_valid", True):
                severity = NotificationSeverity.CRITICAL
                triggered_title = f"Invalid SSL certificate on {website.name}"
                triggered_message = (
                    f"SSL validation failed for {website.url}: "
                    f"{ssl_res.get('error_message') or 'Invalid certificate'}"
                )
            elif days_left is not None and days_left <= days_threshold:
                severity = (
                    NotificationSeverity.CRITICAL
                    if days_left <= 3
                    else NotificationSeverity.WARNING
                )
                triggered_title = f"SSL certificate expiring soon on {website.name}"
                triggered_message = (
                    f"SSL certificate for {website.url} expires in {days_left} day(s)."
                )

        elif alert_type == AlertType.CONTENT_CHANGE and content_res:
            if content_res.get("changes_detected"):
                severity = NotificationSeverity.INFO
                triggered_title = f"Content changed on {website.name}"
                triggered_message = (
                    f"Detected page content change on {website.url}. "
                    f"{content_res.get('diff_summary') or ''}"
                ).strip()

        elif alert_type == AlertType.DNS_CHANGE and dns_res is not None:
            if dns_res.get("changes_detected"):
                severity = NotificationSeverity.WARNING
                triggered_title = f"DNS records changed for {website.name}"
                triggered_message = (
                    f"DNS configuration changed for {website.url}: "
                    f"{dns_res.get('summary') or 'Records updated'}"
                )

        if triggered_title and triggered_message:
            notif = await _create_notification(
                db=db,
                website=website,
                rule=rule,
                title=triggered_title,
                message=triggered_message,
                severity=severity,
            )
            created_ids.append(notif.id)

    # Emit a default critical notification if the site is down and no downtime rule exists
    if (
        http_res
        and not http_res.get("is_up", True)
        and previous_status != WebsiteStatus.DOWN
        and not has_downtime_rule
    ):
        notif = await _create_notification(
            db=db,
            website=website,
            rule=None,
            title=f"{website.name} is DOWN",
            message=(
                f"HTTP check failed for {website.url}: "
                f"{http_res.get('error_message') or 'Unreachable'}"
            ),
            severity=NotificationSeverity.CRITICAL,
        )
        created_ids.append(notif.id)

    if (
        http_res
        and http_res.get("is_up", False)
        and previous_status == WebsiteStatus.DOWN
    ):
        notif = await _create_notification(
            db=db,
            website=website,
            rule=None,
            title=f"{website.name} is back UP",
            message=f"HTTP check succeeded for {website.url} (status {http_res.get('status_code')}).",
            severity=NotificationSeverity.INFO,
        )
        created_ids.append(notif.id)

    return created_ids


async def _persist_http_check(
    db: AsyncSession,
    website: Website,
    now: datetime,
) -> dict[str, Any]:
    result = await check_http(website.url)
    is_up = bool(result["is_up"])
    resp_ms = result.get("response_time_ms")

    if not is_up:
        check_status = CheckStatus.FAILURE
        website.status = WebsiteStatus.DOWN
    elif resp_ms is not None and resp_ms > 3000.0:
        check_status = CheckStatus.WARNING
        website.status = WebsiteStatus.DEGRADED
    else:
        check_status = CheckStatus.SUCCESS
        website.status = WebsiteStatus.UP

    website.last_check_at = now

    check_record = MonitoringCheck(
        website_id=website.id,
        check_type=CheckType.HTTP,
        status=check_status,
        status_code=result["status_code"],
        response_time_ms=resp_ms,
        error_message=result["error_message"],
        raw_response=result,
        checked_at=now,
    )
    db.add(check_record)
    return result


async def _persist_ssl_check(
    db: AsyncSession,
    website: Website,
    now: datetime,
) -> dict[str, Any]:
    parsed = urlparse(website.url)
    hostname = parsed.hostname or website.url
    port = parsed.port or 443

    result = await check_ssl(hostname, port=port)
    is_valid = bool(result["is_valid"])
    days_left = result.get("days_until_expiry")

    ssl_record = SSLCertificate(
        website_id=website.id,
        issuer=result["issuer"],
        subject=result["subject"],
        valid_from=result["valid_from"],
        valid_until=result["valid_until"],
        serial_number=result["serial_number"],
        is_valid=is_valid,
        days_until_expiry=days_left,
        checked_at=now,
    )
    db.add(ssl_record)

    if not is_valid:
        check_status = CheckStatus.FAILURE
    elif days_left is not None and days_left <= 14:
        check_status = CheckStatus.WARNING
    else:
        check_status = CheckStatus.SUCCESS

    check_record = MonitoringCheck(
        website_id=website.id,
        check_type=CheckType.SSL,
        status=check_status,
        error_message=result["error_message"],
        raw_response={
            "issuer": result["issuer"],
            "subject": result["subject"],
            "days_until_expiry": days_left,
            "is_valid": is_valid,
            "serial_number": result["serial_number"],
        },
        checked_at=now,
    )
    db.add(check_record)
    return result


async def _persist_dns_check(
    db: AsyncSession,
    website: Website,
    now: datetime,
) -> dict[str, Any]:
    parsed = urlparse(website.url)
    hostname = parsed.hostname or website.url

    prev_stmt = (
        select(DNSRecord)
        .where(DNSRecord.website_id == website.id)
        .order_by(desc(DNSRecord.checked_at))
        .limit(100)
    )
    prev_rows = (await db.execute(prev_stmt)).scalars().all()
    prev_set = {(r.record_type, r.value) for r in prev_rows}

    records = await check_dns(hostname)
    curr_set = {(r["type"], r["value"]) for r in records}
    changes_detected = bool(prev_set) and prev_set != curr_set

    for rec in records:
        dns_row = DNSRecord(
            website_id=website.id,
            record_type=rec["type"],
            name=rec["name"],
            value=rec["value"],
            ttl=rec["ttl"],
            checked_at=now,
        )
        db.add(dns_row)

    summary = (
        f"Found {len(records)} DNS record(s)"
        if not changes_detected
        else f"DNS records updated (previously {len(prev_set)}, now {len(curr_set)})"
    )
    if not records:
        check_status = CheckStatus.FAILURE
    elif changes_detected:
        check_status = CheckStatus.WARNING
    else:
        check_status = CheckStatus.SUCCESS

    check_record = MonitoringCheck(
        website_id=website.id,
        check_type=CheckType.DNS,
        status=check_status,
        error_message=None if records else "No DNS records resolved",
        raw_response={
            "record_count": len(records),
            "changes_detected": changes_detected,
            "records": records,
        },
        checked_at=now,
    )
    db.add(check_record)

    return {
        "records": records,
        "record_count": len(records),
        "changes_detected": changes_detected,
        "summary": summary,
    }


async def _persist_content_check(
    db: AsyncSession,
    website: Website,
    now: datetime,
) -> dict[str, Any]:
    prev_stmt = (
        select(ContentSnapshot)
        .where(ContentSnapshot.website_id == website.id)
        .order_by(desc(ContentSnapshot.checked_at))
        .limit(1)
    )
    prev_snapshot = (await db.execute(prev_stmt)).scalars().first()
    previous_hash = prev_snapshot.content_hash if prev_snapshot else None

    result = await check_content(website.url, previous_hash=previous_hash)

    if result.get("content_hash"):
        snapshot = ContentSnapshot(
            website_id=website.id,
            content_hash=result["content_hash"],
            content_length=result["content_length"],
            snapshot_url=website.url,
            changes_detected=result["changes_detected"],
            diff_summary=result["diff_summary"],
            checked_at=now,
        )
        db.add(snapshot)

    if result.get("error_message"):
        check_status = CheckStatus.FAILURE
    elif result.get("changes_detected"):
        check_status = CheckStatus.WARNING
    else:
        check_status = CheckStatus.SUCCESS

    check_record = MonitoringCheck(
        website_id=website.id,
        check_type=CheckType.CONTENT,
        status=check_status,
        error_message=result.get("error_message"),
        raw_response={
            "content_hash": result.get("content_hash"),
            "content_length": result.get("content_length"),
            "changes_detected": result.get("changes_detected"),
        },
        checked_at=now,
    )
    db.add(check_record)
    return result


async def run_check(website_id: UUID, check_type: str, db: AsyncSession) -> dict[str, Any]:
    """Run a single monitoring check type for a website and store results."""
    normalized_type = check_type.lower().strip()
    if normalized_type not in VALID_CHECK_TYPES:
        raise ValueError(
            f"Invalid check_type '{check_type}'. Must be one of {VALID_CHECK_TYPES}."
        )

    stmt = select(Website).where(Website.id == website_id)
    website = (await db.execute(stmt)).scalars().first()
    if not website:
        raise ValueError(f"Website {website_id} not found")

    previous_status = website.status
    now = datetime.now(timezone.utc)
    results: dict[str, Any] = {}

    if normalized_type == "http":
        results["http"] = await _persist_http_check(db, website, now)
    elif normalized_type == "ssl":
        results["ssl"] = await _persist_ssl_check(db, website, now)
    elif normalized_type == "dns":
        results["dns"] = await _persist_dns_check(db, website, now)
    elif normalized_type == "content":
        results["content"] = await _persist_content_check(db, website, now)

    notification_ids = await _evaluate_alerts(
        db, website, results, previous_status=previous_status
    )
    await db.commit()

    if settings.MONITORING_MODE == "github_actions":
        from app.workers.tasks import _deliver_notification

        for notif_id in notification_ids:
            await _deliver_notification(notif_id)
    else:
        for notif_id in notification_ids:
            _enqueue_notification_task(notif_id)

    return {
        "website_id": str(website.id),
        "checked_at": now.isoformat(),
        "results": results,
        "notifications_triggered": len(notification_ids),
    }


async def run_all_checks(website_id: UUID, db: AsyncSession) -> dict[str, Any]:
    """Run all monitoring checks (HTTP, SSL, DNS, Content) for a website."""
    stmt = select(Website).where(Website.id == website_id)
    website = (await db.execute(stmt)).scalars().first()
    if not website:
        raise ValueError(f"Website {website_id} not found")

    previous_status = website.status
    now = datetime.now(timezone.utc)
    results: dict[str, Any] = {}
    parsed = urlparse(website.url)

    check_runners: list[tuple[str, Any]] = [
        ("http", _persist_http_check),
        ("dns", _persist_dns_check),
        ("content", _persist_content_check),
    ]
    if parsed.scheme.lower() == "https" or parsed.port == 443:
        check_runners.append(("ssl", _persist_ssl_check))

    for name, runner in check_runners:
        try:
            results[name] = await runner(db, website, now)
        except Exception as exc:
            logger.exception("Check '%s' failed for website %s", name, website.id)
            results[name] = {"error_message": str(exc)}

    notification_ids = await _evaluate_alerts(
        db, website, results, previous_status=previous_status
    )
    await db.commit()

    if settings.MONITORING_MODE == "github_actions":
        from app.workers.tasks import _deliver_notification

        for notif_id in notification_ids:
            await _deliver_notification(notif_id)
    else:
        for notif_id in notification_ids:
            _enqueue_notification_task(notif_id)

    return {
        "website_id": str(website.id),
        "status": website.status.value if hasattr(website.status, "value") else str(website.status),
        "checked_at": now.isoformat(),
        "results": results,
        "notifications_triggered": len(notification_ids),
    }
