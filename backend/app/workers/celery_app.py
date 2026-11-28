"""Celery application and beat schedule configuration."""

from __future__ import annotations

from celery import Celery

from app.core.config import settings

BROKER_URL = getattr(
    settings,
    "CELERY_BROKER_URL",
    getattr(settings, "REDIS_URL", "redis://localhost:6379/0"),
)
RESULT_BACKEND = getattr(
    settings,
    "CELERY_RESULT_BACKEND",
    getattr(settings, "REDIS_URL", "redis://localhost:6379/1"),
)

celery_app = Celery(
    "webguardian",
    broker=BROKER_URL,
    backend=RESULT_BACKEND,
    include=["app.workers.tasks"],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_acks_late=True,
    task_reject_on_worker_lost=True,
    task_track_started=True,
    worker_prefetch_multiplier=1,
    result_expires=3600,
    beat_schedule={
        "run-scheduled-monitoring-checks": {
            "task": "app.workers.tasks.run_scheduled_checks",
            "schedule": float(getattr(settings, "MONITOR_BEAT_INTERVAL_SECONDS", 60.0)),
        },
    },
)
