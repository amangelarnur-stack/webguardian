"""Notification and alert rule ORM models."""

import enum
import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING, Any, Optional

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum as SAEnum,
    Float,
    ForeignKey,
    JSON,
    String,
    Text,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.user import User
    from app.models.website import Website


def _utc_now() -> datetime:
    """Return the current timezone-aware UTC datetime."""
    return datetime.now(timezone.utc)


class AlertType(str, enum.Enum):
    """Supported alert trigger types."""

    DOWNTIME = "downtime"
    SSL_EXPIRY = "ssl_expiry"
    DNS_CHANGE = "dns_change"
    CONTENT_CHANGE = "content_change"
    RESPONSE_TIME = "response_time"
    STATUS_CODE = "status_code"


class NotificationSeverity(str, enum.Enum):
    """Severity levels for generated notifications."""

    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"


class AlertRule(Base):
    """Defines user-configured alert conditions and delivery channels."""

    __tablename__ = "alert_rules"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    website_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("websites.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    alert_type: Mapped[AlertType] = mapped_column(
        SAEnum(
            AlertType,
            name="alert_type",
            values_callable=lambda enum_cls: [member.value for member in enum_cls],
        ),
        nullable=False,
    )
    is_enabled: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
    )
    threshold_value: Mapped[Optional[float]] = mapped_column(
        Float,
        nullable=True,
    )
    notification_channels: Mapped[list[str] | dict[str, Any]] = mapped_column(
        JSON,
        default=list,
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utc_now,
        nullable=False,
    )

    website: Mapped["Website"] = relationship(
        "Website",
        back_populates="alert_rules",
    )
    user: Mapped["User"] = relationship(
        "User",
        back_populates="alert_rules",
    )
    notifications: Mapped[list["Notification"]] = relationship(
        "Notification",
        back_populates="alert_rule",
    )

    def __repr__(self) -> str:
        return (
            f"<AlertRule(id={self.id}, type={self.alert_type.value!r}, "
            f"enabled={self.is_enabled})>"
        )


class Notification(Base):
    """Represents a notification event delivered to a user."""

    __tablename__ = "notifications"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    website_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("websites.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    alert_rule_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("alert_rules.id", ondelete="SET NULL"),
        index=True,
        nullable=True,
    )
    title: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )
    message: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )
    severity: Mapped[NotificationSeverity] = mapped_column(
        SAEnum(
            NotificationSeverity,
            name="notification_severity",
            values_callable=lambda enum_cls: [member.value for member in enum_cls],
        ),
        default=NotificationSeverity.INFO,
        nullable=False,
    )
    is_read: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        index=True,
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utc_now,
        index=True,
        nullable=False,
    )

    user: Mapped["User"] = relationship(
        "User",
        back_populates="notifications",
    )
    website: Mapped["Website"] = relationship(
        "Website",
        back_populates="notifications",
    )
    alert_rule: Mapped[Optional["AlertRule"]] = relationship(
        "AlertRule",
        back_populates="notifications",
    )

    def __repr__(self) -> str:
        return (
            f"<Notification(id={self.id}, severity={self.severity.value!r}, "
            f"is_read={self.is_read})>"
        )
