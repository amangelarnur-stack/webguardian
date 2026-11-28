"""Pydantic schemas for monitoring checks, SSL, DNS, and content snapshots."""

from datetime import datetime
from enum import Enum
from typing import Any, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.website import WebsiteStatus


class CheckType(str, Enum):
    """Supported monitoring check categories."""

    HTTP = "http"
    SSL = "ssl"
    DNS = "dns"
    CONTENT = "content"


class CheckStatus(str, Enum):
    """Outcome statuses for a monitoring check."""

    SUCCESS = "success"
    FAILURE = "failure"
    WARNING = "warning"


class MonitoringCheckResponse(BaseModel):
    """Schema representing a single monitoring check result."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    website_id: UUID
    check_type: CheckType
    status: CheckStatus
    response_time_ms: Optional[float] = None
    status_code: Optional[int] = None
    error_message: Optional[str] = None
    raw_response: Optional[dict[str, Any]] = None
    checked_at: datetime


class SSLCertificateResponse(BaseModel):
    """Schema representing SSL/TLS certificate inspection results."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    website_id: UUID
    issuer: Optional[str] = None
    subject: Optional[str] = None
    valid_from: Optional[datetime] = None
    valid_until: Optional[datetime] = None
    serial_number: Optional[str] = None
    is_valid: bool
    days_until_expiry: Optional[int] = None
    checked_at: datetime


class DNSRecordResponse(BaseModel):
    """Schema representing a captured DNS record."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    website_id: UUID
    record_type: str
    name: str
    value: str
    ttl: Optional[int] = None
    checked_at: datetime


class ContentSnapshotResponse(BaseModel):
    """Schema representing a website content snapshot and diff summary."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    website_id: UUID
    content_hash: str
    content_length: int
    snapshot_url: Optional[str] = None
    changes_detected: bool
    diff_summary: Optional[str] = None
    checked_at: datetime


class MonitoringOverview(BaseModel):
    """Aggregated monitoring statistics and latest state for a website."""

    website_id: UUID
    status: WebsiteStatus
    uptime_percentage: float = Field(..., ge=0.0, le=100.0)
    avg_response_time_ms: Optional[float] = Field(default=None, ge=0.0)
    total_checks: int = Field(..., ge=0)
    successful_checks: int = Field(..., ge=0)
    failed_checks: int = Field(..., ge=0)
    warning_checks: int = Field(default=0, ge=0)
    last_checked_at: Optional[datetime] = None
    ssl_certificate: Optional[SSLCertificateResponse] = None
    latest_checks: list[MonitoringCheckResponse] = Field(default_factory=list)


class DashboardMonitoringOverview(BaseModel):
    """User-scoped aggregate data used by the dashboard."""

    totalWebsites: int = Field(..., ge=0)
    websitesUp: int = Field(..., ge=0)
    websitesDown: int = Field(..., ge=0)
    websitesDegraded: int = Field(..., ge=0)
    avgResponseTime: float = Field(..., ge=0.0)
    recentChecks: list[dict[str, Any]] = Field(default_factory=list)
    totalChange: float | None = None
    upChange: float | None = None
    downChange: float | None = None
    responseTimeChange: float | None = None


class MonitoringHistory(BaseModel):
    """Paginated list of historical monitoring check records."""

    items: list[MonitoringCheckResponse]
    total: int = Field(..., ge=0)
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1)
    pages: int = Field(default=0, ge=0)
