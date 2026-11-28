"""Celery background tasks for scheduled monitoring and notification delivery."""

from __future__ import annotations

import asyncio
import logging
import smtplib
from datetime import datetime, timezone
from email.message import EmailMessage
from typing import Any
from uuid import UUID

import httpx
from sqlalchemy import select

from app.core.config import settings
from app.core.database import AsyncSessionLocal
from app.models.notification import AlertRule, Notification
from app.models.user import User
from app.models.website import Website
from app.services import monitor_orchestrator
from app.workers.celery_app import celery_app

logger = logging.getLogger(__name__)

_worker_event_loop: asyncio.AbstractEventLoop | None = None


def _run_async(coro: Any) -> Any:
    """Run async work on one persistent loop per Celery worker process.

    SQLAlchemy's async engine pools asyncpg connections, which are bound to the
    event loop that created them. Creating and closing a fresh loop per task
    makes later tasks reuse connections from a closed loop.
    """
    global _worker_event_loop
    if _worker_event_loop is None or _worker_event_loop.is_closed():
        _worker_event_loop = asyncio.new_event_loop()
        asyncio.set_event_loop(_worker_event_loop)
    return _worker_event_loop.run_until_complete(coro)


def _ensure_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


async def _find_and_enqueue_due_websites() -> dict[str, Any]:
    """Find all active websites due for a monitoring check and enqueue tasks."""
    now = datetime.now(timezone.utc)
    enqueued_ids: list[str] = []

    async with AsyncSessionLocal() as db:
        websites = list(
            (
                await db.execute(
                    select(Website).where(Website.is_active.is_(True))
                )
            )
            .scalars()
            .all()
        )

        for website in websites:
            interval = max(int(website.check_interval_seconds or 300), 30)
            last_checked = _ensure_utc(website.last_check_at)

            is_due = (
                last_checked is None
                or (now - last_checked).total_seconds() >= interval
            )
            if is_due:
                run_website_check.delay(str(website.id))
                enqueued_ids.append(str(website.id))

    logger.info("Scheduled check scan complete: enqueued %d website(s)", len(enqueued_ids))
    return {
        "scanned_at": now.isoformat(),
        "enqueued_count": len(enqueued_ids),
        "enqueued_website_ids": enqueued_ids,
    }


async def _execute_website_check(website_id: UUID) -> dict[str, Any]:
    async with AsyncSessionLocal() as db:
        return await monitor_orchestrator.run_all_checks(website_id, db)


def _send_email_sync(recipient_email: str, subject: str, body: str) -> bool:
    """Send a notification email via SMTP when SMTP settings are configured."""
    smtp_host = getattr(settings, "SMTP_HOST", None)
    if not smtp_host:
        logger.info(
            "SMTP_HOST not configured; skipping email delivery to %s (%s)",
            recipient_email,
            subject,
        )
        return False

    smtp_port = int(getattr(settings, "SMTP_PORT", 587))
    smtp_user = getattr(settings, "SMTP_USER", None)
    smtp_password = getattr(settings, "SMTP_PASSWORD", None)
    from_email = getattr(settings, "SMTP_FROM_EMAIL", "noreply@webguardian.local")
    use_tls = bool(getattr(settings, "SMTP_TLS", True))

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = from_email
    msg["To"] = recipient_email
    msg.set_content(body)

    with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
        if use_tls:
            server.starttls()
        if smtp_user and smtp_password:
            server.login(smtp_user, smtp_password)
        server.send_message(msg)

    return True


def _extract_channels(alert_rule: AlertRule | None) -> tuple[list[str], dict[str, Any]]:
    """Normalize AlertRule.notification_channels (list or dict) into channel names and config."""
    if alert_rule is None or not alert_rule.notification_channels:
        return ["in_app"], {}

    raw = alert_rule.notification_channels
    if isinstance(raw, list):
        return [str(ch).lower() for ch in raw], {}
    if isinstance(raw, dict):
        channels = raw.get("channels") or list(raw.keys())
        return [str(ch).lower() for ch in channels], raw
    return ["in_app"], {}


async def _deliver_notification(notification_id: UUID) -> dict[str, Any]:
    async with AsyncSessionLocal() as db:
        notif = (
            await db.execute(
                select(Notification).where(Notification.id == notification_id)
            )
        ).scalars().first()
        if notif is None:
            logger.warning("Notification %s not found; skipping delivery", notification_id)
            return {"status": "not_found", "notification_id": str(notification_id)}

        user = (
            await db.execute(select(User).where(User.id == notif.user_id))
        ).scalars().first()

        alert_rule: AlertRule | None = None
        if notif.alert_rule_id is not None:
            alert_rule = (
                await db.execute(select(AlertRule).where(AlertRule.id == notif.alert_rule_id))
            ).scalars().first()

        channels, channel_config = _extract_channels(alert_rule)
        severity_str = (
            notif.severity.value if hasattr(notif.severity, "value") else str(notif.severity)
        )
        results: dict[str, bool] = {}

        for channel in channels:
            if channel == "email" and user and user.email:
                results["email"] = await asyncio.to_thread(
                    _send_email_sync,
                    user.email,
                    f"[WebGuardian] {notif.title}",
                    notif.message,
                )
            elif channel in ("webhook", "slack", "discord"):
                webhook_url = (
                    channel_config.get(f"{channel}_url")
                    or channel_config.get("webhook_url")
                    or channel_config.get("url")
                )
                if webhook_url:
                    payload: dict[str, Any] = {
                        "notification_id": str(notif.id),
                        "title": notif.title,
                        "message": notif.message,
                        "severity": severity_str,
                        "website_id": str(notif.website_id),
                        "timestamp": datetime.now(timezone.utc).isoformat(),
                    }
                    if channel == "slack":
                        payload = {"text": f"*{notif.title}*\n{notif.message}"}
                    elif channel == "discord":
                        payload = {"content": f"**{notif.title}**\n{notif.message}"}

                    async with httpx.AsyncClient(timeout=10.0) as client:
                        resp = await client.post(str(webhook_url), json=payload)
                        resp.raise_for_status()
                    results[channel] = True
                else:
                    logger.warning(
                        "Webhook URL missing for channel '%s' on notification %s",
                        channel,
                        notification_id,
                    )
                    results[channel] = False
            elif channel == "in_app":
                results["in_app"] = True

        return {
            "status": "processed",
            "notification_id": str(notif.id),
            "channels": results,
        }


@celery_app.task(name="app.workers.tasks.run_scheduled_checks")
def run_scheduled_checks() -> dict[str, Any]:
    """Periodic beat task: find active websites due for monitoring and dispatch checks."""
    return _run_async(_find_and_enqueue_due_websites())


@celery_app.task(
    bind=True,
    name="app.workers.tasks.run_website_check",
    max_retries=3,
    default_retry_delay=30,
)
def run_website_check(self: Any, website_id: str) -> dict[str, Any]:
    """Run all monitoring checks for a single website."""
    try:
        return _run_async(_execute_website_check(UUID(website_id)))
    except ValueError as exc:
        logger.error("Invalid or missing website %s: %s", website_id, exc)
        return {"status": "error", "website_id": website_id, "detail": str(exc)}
    except Exception as exc:
        logger.exception("Error running checks for website %s", website_id)
        raise self.retry(exc=exc)


@celery_app.task(
    bind=True,
    name="app.workers.tasks.send_notification",
    max_retries=3,
    default_retry_delay=60,
)
def send_notification(self: Any, notification_id: str) -> dict[str, Any]:
    """Process and deliver a triggered notification."""
    try:
        return _run_async(_deliver_notification(UUID(notification_id)))
    except Exception as exc:
        logger.exception("Failed to send notification %s", notification_id)
        raise self.retry(exc=exc)
