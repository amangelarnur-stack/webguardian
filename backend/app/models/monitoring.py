"""Monitoring ORM models for HTTP, SSL, DNS, and content checks."""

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
    Integer,
    JSON,
    String,
    Text,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.website import Website


def _utc_now() -> datetime:
    """Return the current timezone-aware UTC datetime."""
    return datetime.now(timezone.utc)


class CheckType(str, enum.Enum):
    """Supported monitoring check categories."""

    HTTP = "http"
    SSL = "ssl"
    DNS = "dns"
    CONTENT = "content"


class CheckStatus(str, enum.Enum):
    """Outcome statuses for a monitoring check."""

    SUCCESS = "success"
    FAILURE = "failure"
    WARNING = "warning"


class MonitoringCheck(Base):
    """Records the result of an individual monitoring check on a website."""

    __tablename__ = "monitoring_checks"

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
    check_type: Mapped[CheckType] = mapped_column(
        SAEnum(
            CheckType,
            name="check_type",
            values_callable=lambda enum_cls: [member.value for member in enum_cls],
        ),
        nullable=False,
        index=True,
    )
    status: Mapped[CheckStatus] = mapped_column(
        SAEnum(
            CheckStatus,
            name="check_status",
            values_callable=lambda enum_cls: [member.value for member in enum_cls],
        ),
        nullable=False,
        index=True,
    )
    response_time_ms: Mapped[Optional[float]] = mapped_column(
        Float,
        nullable=True,
    )
    status_code: Mapped[Optional[int]] = mapped_column(
        Integer,
        nullable=True,
    )
    error_message: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
    )
    raw_response: Mapped[Optional[dict[str, Any]]] = mapped_column(
        JSON,
        nullable=True,
    )
    checked_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utc_now,
        index=True,
        nullable=False,
    )

    website: Mapped["Website"] = relationship(
        "Website",
        back_populates="monitoring_checks",
    )

    def __repr__(self) -> str:
        return (
            f"<MonitoringCheck(id={self.id}, type={self.check_type.value!r}, "
            f"status={self.status.value!r})>"
        )


class SSLCertificate(Base):
    """Stores parsed SSL/TLS certificate metadata for a monitored website."""

    __tablename__ = "ssl_certificates"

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
    issuer: Mapped[Optional[str]] = mapped_column(
        String(512),
        nullable=True,
    )
    subject: Mapped[Optional[str]] = mapped_column(
        String(512),
        nullable=True,
    )
    valid_from: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    valid_until: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    serial_number: Mapped[Optional[str]] = mapped_column(
        String(255),
        nullable=True,
    )
    is_valid: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
    )
    days_until_expiry: Mapped[Optional[int]] = mapped_column(
        Integer,
        nullable=True,
    )
    checked_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utc_now,
        index=True,
        nullable=False,
    )

    website: Mapped["Website"] = relationship(
        "Website",
        back_populates="ssl_certificates",
    )

    def __repr__(self) -> str:
        return (
            f"<SSLCertificate(id={self.id}, website_id={self.website_id}, "
            f"is_valid={self.is_valid})>"
        )


class DNSRecord(Base):
    """Stores observed DNS records for a monitored website."""

    __tablename__ = "dns_records"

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
    record_type: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )
    value: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )
    ttl: Mapped[Optional[int]] = mapped_column(
        Integer,
        nullable=True,
    )
    checked_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utc_now,
        index=True,
        nullable=False,
    )

    website: Mapped["Website"] = relationship(
        "Website",
        back_populates="dns_records",
    )

    def __repr__(self) -> str:
        return (
            f"<DNSRecord(id={self.id}, type={self.record_type!r}, "
            f"name={self.name!r})>"
        )


class ContentSnapshot(Base):
    """Stores website content hashes and change-detection summaries."""

    __tablename__ = "content_snapshots"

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
    content_hash: Mapped[str] = mapped_column(
        String(128),
        nullable=False,
    )
    content_length: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )
    snapshot_url: Mapped[Optional[str]] = mapped_column(
        String(2048),
        nullable=True,
    )
    changes_detected: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
    )
    diff_summary: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
    )
    checked_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utc_now,
        index=True,
        nullable=False,
    )

    website: Mapped["Website"] = relationship(
        "Website",
        back_populates="content_snapshots",
    )

    def __repr__(self) -> str:
        return (
            f"<ContentSnapshot(id={self.id}, website_id={self.website_id}, "
            f"changes_detected={self.changes_detected})>"
        )
