"""Notification and alert rule management routes."""

from __future__ import annotations

from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import desc, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_active_user
from app.core.database import get_db
from app.models.notification import AlertRule, Notification, NotificationSeverity
from app.models.user import User
from app.models.website import Website
from app.schemas.notification import (
    AlertRuleCreate,
    AlertRuleResponse,
    AlertRuleUpdate,
    NotificationListResponse,
    NotificationResponse,
)

# Prefix /api/notifications is applied by app.main._register_api_routers
router = APIRouter()


async def _verify_website_ownership(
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


async def _get_owned_alert_rule(
    rule_id: UUID,
    user_id: UUID,
    db: AsyncSession,
) -> AlertRule:
    stmt = select(AlertRule).where(
        AlertRule.id == rule_id,
        AlertRule.user_id == user_id,
    )
    rule = (await db.execute(stmt)).scalars().first()
    if rule is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Alert rule not found",
        )
    return rule


@router.get("/", response_model=NotificationListResponse)
async def list_notifications(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    is_read: bool | None = Query(None),
    website_id: UUID | None = Query(None),
    severity: NotificationSeverity | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> dict[str, Any]:
    """List paginated notifications for the authenticated user."""
    conditions: list[Any] = [Notification.user_id == current_user.id]
    if is_read is not None:
        conditions.append(Notification.is_read == is_read)
    if website_id is not None:
        conditions.append(Notification.website_id == website_id)
    if severity is not None:
        conditions.append(Notification.severity == severity)

    total = int(
        (
            await db.execute(
                select(func.count()).select_from(Notification).where(*conditions)
            )
        ).scalar()
        or 0
    )

    unread_count = int(
        (
            await db.execute(
                select(func.count())
                .select_from(Notification)
                .where(Notification.user_id == current_user.id, Notification.is_read.is_(False))
            )
        ).scalar()
        or 0
    )

    offset = (page - 1) * page_size
    items = list(
        (
            await db.execute(
                select(Notification)
                .where(*conditions)
                .order_by(desc(Notification.created_at))
                .offset(offset)
                .limit(page_size)
            )
        )
        .scalars()
        .all()
    )

    return {
        "items": items,
        "total": total,
        "unread_count": unread_count,
        "page": page,
        "page_size": page_size,
    }


@router.put("/read-all")
async def mark_all_notifications_read(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> dict[str, Any]:
    """Mark all unread notifications for the current user as read."""
    stmt = (
        update(Notification)
        .where(Notification.user_id == current_user.id, Notification.is_read.is_(False))
        .values(is_read=True)
    )
    result = await db.execute(stmt)
    await db.commit()

    return {
        "message": "All notifications marked as read",
        "updated_count": result.rowcount or 0,
    }


@router.get("/alert-rules", response_model=list[AlertRuleResponse])
async def list_alert_rules(
    website_id: UUID | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> list[AlertRule]:
    """List alert rules owned by the current user."""
    conditions: list[Any] = [AlertRule.user_id == current_user.id]
    if website_id is not None:
        conditions.append(AlertRule.website_id == website_id)

    stmt = (
        select(AlertRule)
        .where(*conditions)
        .order_by(desc(AlertRule.created_at))
    )
    return list((await db.execute(stmt)).scalars().all())


@router.post(
    "/alert-rules",
    response_model=AlertRuleResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_alert_rule(
    payload: AlertRuleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> AlertRule:
    """Create a new alert rule for a monitored website."""
    await _verify_website_ownership(payload.website_id, current_user.id, db)

    rule = AlertRule(
        website_id=payload.website_id,
        user_id=current_user.id,
        alert_type=payload.alert_type,
        is_enabled=payload.is_enabled,
        threshold_value=payload.threshold_value,
        notification_channels=payload.notification_channels,
    )
    db.add(rule)
    await db.commit()
    await db.refresh(rule)
    return rule


@router.put("/alert-rules/{rule_id}", response_model=AlertRuleResponse)
async def update_alert_rule(
    rule_id: UUID,
    payload: AlertRuleUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> AlertRule:
    """Update an existing alert rule."""
    rule = await _get_owned_alert_rule(rule_id, current_user.id, db)
    update_data = payload.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(rule, key, value)

    await db.commit()
    await db.refresh(rule)
    return rule


@router.delete(
    "/alert-rules/{rule_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
    response_model=None,
)
async def delete_alert_rule(
    rule_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> None:
    """Delete an alert rule."""
    rule = await _get_owned_alert_rule(rule_id, current_user.id, db)
    await db.delete(rule)
    await db.commit()


@router.put("/{notification_id}/read", response_model=NotificationResponse)
async def mark_notification_read(
    notification_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Notification:
    """Mark a single notification as read."""
    result = await db.execute(
        select(Notification).where(
            Notification.id == notification_id,
            Notification.user_id == current_user.id,
        )
    )
    notification = result.scalars().first()
    if notification is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found",
        )

    notification.is_read = True
    await db.commit()
    await db.refresh(notification)
    return notification
