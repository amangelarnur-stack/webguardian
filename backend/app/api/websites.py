"""Website management, verification, and manual check routes."""

from __future__ import annotations

import hashlib
import hmac
import ipaddress
import logging
import re
from typing import Any, Literal
from urllib.parse import urlparse
from uuid import UUID

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_active_user
from app.core.config import settings
from app.core.database import get_db
from app.models.user import User
from app.models.website import Website, WebsiteStatus
from app.schemas.website import (
    WebsiteCreate,
    WebsiteListResponse,
    WebsiteResponse,
    WebsiteUpdate,
)
from app.services import monitor_orchestrator
from app.services.dns_checker import check_dns

# Prefix /api/websites is applied by app.main._register_api_routers
router = APIRouter()
logger = logging.getLogger(__name__)

META_TAG_PATTERN = re.compile(
    r'<meta[^>]+name=["\']webguardian-verification["\'][^>]+content=["\']([^"\']+)["\']'
    r'|<meta[^>]+content=["\']([^"\']+)["\'][^>]+name=["\']webguardian-verification["\']',
    re.IGNORECASE,
)


class VerifyWebsiteRequest(BaseModel):
    method: Literal["meta_tag", "dns_txt"] = "meta_tag"
    verify_now: bool = True


class VerifyWebsiteResponse(BaseModel):
    website_id: UUID
    is_verified: bool
    method: str
    verification_token: str
    instructions: str
    detail: str


class ManualCheckRequest(BaseModel):
    check_type: Literal["all", "http", "ssl", "dns", "content"] = "all"


def _validate_website_url(raw_url: str) -> str:
    """Validate and normalize a website URL, rejecting unsafe or malformed targets."""
    url = str(raw_url).strip()
    parsed = urlparse(url)

    if parsed.scheme.lower() not in ("http", "https"):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Website URL must start with http:// or https://",
        )

    if not parsed.netloc or not parsed.hostname:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Website URL must include a valid hostname",
        )

    hostname = parsed.hostname.lower()
    if hostname in ("localhost", "localhost.localdomain"):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Monitoring localhost URLs is not permitted",
        )

    try:
        ip_obj = ipaddress.ip_address(hostname)
        if (
            ip_obj.is_private
            or ip_obj.is_loopback
            or ip_obj.is_link_local
            or ip_obj.is_reserved
            or ip_obj.is_multicast
        ):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Monitoring private or reserved IP addresses is not permitted",
            )
    except ValueError:
        if "." not in hostname:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Website URL must contain a fully qualified domain name",
            )

    return url


def _derive_verification_token(website: Website) -> str:
    """Derive a deterministic HMAC verification token for a website."""
    digest = hmac.new(
        settings.SECRET_KEY.encode("utf-8"),
        f"{website.user_id}:{website.id}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return f"wg-verify-{digest[:32]}"


async def _get_owned_website(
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


@router.get("/", response_model=WebsiteListResponse)
async def list_websites(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    is_active: bool | None = Query(None),
    status_filter: WebsiteStatus | None = Query(None, alias="status"),
    search: str | None = Query(None, min_length=1, max_length=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> dict[str, Any]:
    """List the authenticated user's monitored websites with pagination and filtering."""
    conditions: list[Any] = [Website.user_id == current_user.id]
    if is_active is not None:
        conditions.append(Website.is_active == is_active)
    if status_filter is not None:
        conditions.append(Website.status == status_filter)
    if search:
        pattern = f"%{search.strip()}%"
        conditions.append((Website.name.ilike(pattern)) | (Website.url.ilike(pattern)))

    total = int(
        (await db.execute(select(func.count()).select_from(Website).where(*conditions))).scalar()
        or 0
    )

    offset = (page - 1) * page_size
    websites = list(
        (
            await db.execute(
                select(Website)
                .where(*conditions)
                .order_by(Website.created_at.desc())
                .offset(offset)
                .limit(page_size)
            )
        )
        .scalars()
        .all()
    )

    return {
        "items": websites,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.post("/", response_model=WebsiteResponse, status_code=status.HTTP_201_CREATED)
async def create_website(
    payload: WebsiteCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Website:
    """Register a new website for monitoring."""
    normalized_url = _validate_website_url(str(payload.url))

    count_stmt = (
        select(func.count())
        .select_from(Website)
        .where(Website.user_id == current_user.id)
    )
    current_count = int((await db.execute(count_stmt)).scalar() or 0)
    if current_count >= settings.MAX_WEBSITES_PER_USER:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Website limit reached (maximum {settings.MAX_WEBSITES_PER_USER} "
                "websites per user)"
            ),
        )

    dup_stmt = select(Website).where(
        Website.user_id == current_user.id,
        Website.url == normalized_url,
    )
    if (await db.execute(dup_stmt)).scalars().first() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You are already monitoring this URL",
        )

    website = Website(
        user_id=current_user.id,
        url=normalized_url,
        name=payload.name.strip(),
        is_verified=False,
        is_active=payload.is_active,
        check_interval_seconds=payload.check_interval_seconds,
        status=WebsiteStatus.UNKNOWN,
    )
    db.add(website)
    await db.commit()
    await db.refresh(website)
    if website.is_active and settings.MONITORING_MODE != "github_actions":
        try:
            from app.workers.tasks import run_website_check

            run_website_check.delay(str(website.id))
        except Exception:
            # The periodic scheduler will pick this site up if the broker is down.
            logger.exception(
                "Could not schedule first monitoring check for website %s", website.id
            )
    return website


@router.get("/{website_id}", response_model=WebsiteResponse)
async def get_website(
    website_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Website:
    """Get detailed information for a specific website."""
    return await _get_owned_website(website_id, current_user.id, db)


@router.put("/{website_id}", response_model=WebsiteResponse)
async def update_website(
    website_id: UUID,
    payload: WebsiteUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Website:
    """Update website monitoring configuration."""
    website = await _get_owned_website(website_id, current_user.id, db)
    update_data = payload.model_dump(exclude_unset=True)

    if "url" in update_data and update_data["url"] is not None:
        new_url = _validate_website_url(str(update_data["url"]))
        if new_url != website.url:
            dup_stmt = select(Website).where(
                Website.user_id == current_user.id,
                Website.url == new_url,
                Website.id != website.id,
            )
            if (await db.execute(dup_stmt)).scalars().first() is not None:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Another monitored website already uses this URL",
                )
            website.url = new_url
            website.is_verified = False

    if "name" in update_data and update_data["name"] is not None:
        website.name = update_data["name"].strip()

    if "is_active" in update_data and update_data["is_active"] is not None:
        website.is_active = update_data["is_active"]

    if (
        "check_interval_seconds" in update_data
        and update_data["check_interval_seconds"] is not None
    ):
        website.check_interval_seconds = update_data["check_interval_seconds"]

    await db.commit()
    await db.refresh(website)
    return website


@router.delete(
    "/{website_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
    response_model=None,
)
async def delete_website(
    website_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> None:
    """Delete a monitored website and its associated records."""
    website = await _get_owned_website(website_id, current_user.id, db)
    await db.delete(website)
    await db.commit()


@router.post("/{website_id}/verify", response_model=VerifyWebsiteResponse)
async def verify_website(
    website_id: UUID,
    payload: VerifyWebsiteRequest | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> VerifyWebsiteResponse:
    """Initiate or complete domain ownership verification via meta tag or DNS TXT record."""
    website = await _get_owned_website(website_id, current_user.id, db)
    req = payload or VerifyWebsiteRequest()
    token = _derive_verification_token(website)
    hostname = urlparse(website.url).hostname or website.url

    if req.method == "meta_tag":
        instructions = (
            f'Add `<meta name="webguardian-verification" content="{token}" />` '
            f"inside the `<head>` section of {website.url}."
        )
    else:
        instructions = (
            f"Add a DNS TXT record on `{hostname}` (or `_webguardian.{hostname}`) "
            f"with value `webguardian-verification={token}`."
        )

    if website.is_verified:
        return VerifyWebsiteResponse(
            website_id=website.id,
            is_verified=True,
            method=req.method,
            verification_token=token,
            instructions=instructions,
            detail="Website ownership is already verified.",
        )

    if not req.verify_now:
        return VerifyWebsiteResponse(
            website_id=website.id,
            is_verified=False,
            method=req.method,
            verification_token=token,
            instructions=instructions,
            detail="Verification initiated. Follow the instructions and re-run verification.",
        )

    verified = False
    detail = "Verification token not found yet."

    if req.method == "meta_tag":
        try:
            async with httpx.AsyncClient(timeout=10.0, follow_redirects=True) as client:
                response = await client.get(website.url)
                response.raise_for_status()
            matches = META_TAG_PATTERN.findall(response.text)
            found_tokens = {m[0] or m[1] for m in matches}
            if token in found_tokens:
                verified = True
                detail = "Ownership verified via HTML meta tag."
            else:
                detail = "Meta tag with matching verification token was not found on the page."
        except httpx.HTTPError as exc:
            detail = f"Failed to fetch website for meta tag verification: {exc}"
    else:
        expected_txt = f"webguardian-verification={token}"
        txt_records = await check_dns(hostname, record_types=["TXT"])
        sub_records = await check_dns(f"_webguardian.{hostname}", record_types=["TXT"])
        values = {rec["value"] for rec in (*txt_records, *sub_records)}
        if expected_txt in values or token in values:
            verified = True
            detail = "Ownership verified via DNS TXT record."
        else:
            detail = "Matching DNS TXT verification record was not found."

    if verified:
        website.is_verified = True
        await db.commit()
        await db.refresh(website)

    return VerifyWebsiteResponse(
        website_id=website.id,
        is_verified=website.is_verified,
        method=req.method,
        verification_token=token,
        instructions=instructions,
        detail=detail,
    )


@router.post("/{website_id}/check", status_code=status.HTTP_200_OK)
async def trigger_manual_check(
    website_id: UUID,
    payload: ManualCheckRequest | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> dict[str, Any]:
    """Trigger an immediate monitoring check for a website."""
    website = await _get_owned_website(website_id, current_user.id, db)
    check_type = payload.check_type if payload else "all"

    if check_type == "all":
        return await monitor_orchestrator.run_all_checks(website.id, db)
    return await monitor_orchestrator.run_check(website.id, check_type, db)
