"""Pydantic schemas for website registration and management."""

from datetime import datetime
from enum import Enum
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, HttpUrl


class WebsiteStatus(str, Enum):
    """Operational status values for a monitored website."""

    UNKNOWN = "unknown"
    UP = "up"
    DOWN = "down"
    DEGRADED = "degraded"


class WebsiteBase(BaseModel):
    """Shared website configuration attributes."""

    name: str = Field(..., min_length=1, max_length=255)
    check_interval_seconds: int = Field(default=300, ge=30, le=86400)


class WebsiteCreate(WebsiteBase):
    """Schema for adding a new website to monitor."""

    url: HttpUrl
    is_active: bool = True


class WebsiteUpdate(BaseModel):
    """Schema for partially updating a monitored website."""

    url: Optional[HttpUrl] = None
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    is_active: Optional[bool] = None
    check_interval_seconds: Optional[int] = Field(default=None, ge=30, le=86400)


class WebsiteResponse(WebsiteBase):
    """Website representation returned by API endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    url: str
    is_verified: bool
    is_active: bool
    last_check_at: Optional[datetime] = None
    status: WebsiteStatus
    created_at: datetime
    updated_at: datetime


class WebsiteListResponse(BaseModel):
    """Paginated list of websites."""

    items: list[WebsiteResponse]
    total: int = Field(..., ge=0)
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1)
