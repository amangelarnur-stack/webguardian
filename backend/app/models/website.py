"""Website ORM model and status enumeration."""

import enum
import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING, Optional

from sqlalchemy import (
    Boolean,
    DateTime,
    Enum as SAEnum,
    ForeignKey,
    Integer,
    String,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.config import settings
from app.core.database import Base

if TYPE_CHECKING:
    from app.models.monitoring import (
        ContentSnapshot,
        DNSRecord,
        MonitoringCheck,
        SSLCertificate,
    )
    from app.models.notification import AlertRule, Notification
    from app.models.user import User


def _utc_now() -> datetime:
    """Return the current timezone-aware UTC datetime."""
    return datetime.now(timezone.utc)


class WebsiteStatus(str, enum.Enum):
    """Operational status values for a monitored website."""

    UNKNOWN = "unknown"
    UP = "up"
    DOWN = "down"
    DEGRADED = "degraded"


class Website(Base):
    """Represents a website registered for uptime and security monitoring."""

    __tablename__ = "websites"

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
    url: Mapped[str] = mapped_column(
        String(2048),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )
    is_verified: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
    )
    check_interval_seconds: Mapped[int] = mapped_column(
        Integer,
        default=settings.DEFAULT_CHECK_INTERVAL_SECONDS,
        nullable=False,
    )
    last_check_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    status: Mapped[WebsiteStatus] = mapped_column(
        SAEnum(
            WebsiteStatus,
            name="website_status",
            values_callable=lambda enum_cls: [member.value for member in enum_cls],
        ),
        default=WebsiteStatus.UNKNOWN,
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utc_now,
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utc_now,
        onupdate=_utc_now,
        nullable=False,
    )

    user: Mapped["User"] = relationship(
        "User",
        back_populates="websites",
    )
    monitoring_checks: Mapped[list["MonitoringCheck"]] = relationship(
        "MonitoringCheck",
        back_populates="website",
        cascade="all, delete-orphan",
    )
    ssl_certificates: Mapped[list["SSLCertificate"]] = relationship(
        "SSLCertificate",
        back_populates="website",
        cascade="all, delete-orphan",
    )
    dns_records: Mapped[list["DNSRecord"]] = relationship(
        "DNSRecord",
        back_populates="website",
        cascade="all, delete-orphan",
    )
    content_snapshots: Mapped[list["ContentSnapshot"]] = relationship(
        "ContentSnapshot",
        back_populates="website",
        cascade="all, delete-orphan",
    )
    alert_rules: Mapped[list["AlertRule"]] = relationship(
        "AlertRule",
        back_populates="website",
        cascade="all, delete-orphan",
    )
    notifications: Mapped[list["Notification"]] = relationship(
        "Notification",
        back_populates="website",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<Website(id={self.id}, name={self.name!r}, status={self.status.value!r})>"
