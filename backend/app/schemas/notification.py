"""Pydantic schemas for alert rules and user notifications."""

from datetime import datetime
from enum import Enum
from typing import Any, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class AlertType(str, Enum):
    """Supported alert trigger types."""

    DOWNTIME = "downtime"
    SSL_EXPIRY = "ssl_expiry"
    DNS_CHANGE = "dns_change"
    CONTENT_CHANGE = "content_change"
    RESPONSE_TIME = "response_time"
    STATUS_CODE = "status_code"


class NotificationSeverity(str, Enum):
    """Severity levels for generated notifications."""

    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"


class AlertRuleBase(BaseModel):
    """Shared alert rule attributes."""

    alert_type: AlertType
    is_enabled: bool = True
    threshold_value: Optional[float] = None
    notification_channels: list[str] | dict[str, Any] = Field(default_factory=list)


class AlertRuleCreate(AlertRuleBase):
    """Schema for creating a new alert rule on a website."""

    website_id: UUID


class AlertRuleUpdate(BaseModel):
    """Schema for partially updating an alert rule."""

    alert_type: Optional[AlertType] = None
    is_enabled: Optional[bool] = None
    threshold_value: Optional[float] = None
    notification_channels: Optional[list[str] | dict[str, Any]] = None


class AlertRuleResponse(AlertRuleBase):
    """Alert rule representation returned by API endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    website_id: UUID
    user_id: UUID
    created_at: datetime


class NotificationResponse(BaseModel):
    """Notification representation returned by API endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    website_id: UUID
    alert_rule_id: Optional[UUID] = None
    title: str
    message: str
    severity: NotificationSeverity
    is_read: bool
    created_at: datetime


class NotificationListResponse(BaseModel):
    """Paginated list of notifications with unread count metadata."""

    items: list[NotificationResponse]
    total: int = Field(..., ge=0)
    unread_count: int = Field(default=0, ge=0)
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1)
