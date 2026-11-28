"""Web page content change detection service."""

from __future__ import annotations

import difflib
import hashlib
import logging
from typing import Any

import httpx

logger = logging.getLogger(__name__)

DEFAULT_USER_AGENT = "WebGuardian-ContentMonitor/1.0 (+https://webguardian.local)"
MAX_DIFF_CHARS = 2000


def _build_diff_summary(
    previous_hash: str,
    new_hash: str,
    content_length: int,
    previous_text: str | None = None,
    current_text: str | None = None,
) -> str:
    """Create a concise human-readable summary of detected content changes."""
    if previous_text is not None and current_text is not None:
        diff_lines = list(
            difflib.unified_diff(
                previous_text.splitlines(),
                current_text.splitlines(),
                fromfile="previous",
                tofile="current",
                lineterm="",
                n=2,
            )
        )
        if diff_lines:
            added = sum(
                1 for line in diff_lines if line.startswith("+") and not line.startswith("+++")
            )
            removed = sum(
                1 for line in diff_lines if line.startswith("-") and not line.startswith("---")
            )
            snippet = "\n".join(diff_lines)
            if len(snippet) > MAX_DIFF_CHARS:
                snippet = snippet[:MAX_DIFF_CHARS] + "\n... [truncated]"
            return f"+{added} / -{removed} lines changed\n{snippet}"

    return (
        f"Content hash changed from {previous_hash[:12]}... to {new_hash[:12]}... "
        f"(new size: {content_length} bytes)"
    )


async def check_content(
    url: str,
    previous_hash: str | None = None,
    previous_content: str | None = None,
    timeout: float = 15.0,
) -> dict[str, Any]:
    """Fetch page content, compute its SHA-256 hash, and detect changes.

    Returns:
        Dictionary containing:
            - content_hash (str | None)
            - content_length (int)
            - changes_detected (bool)
            - diff_summary (str | None)
            - error_message (str | None)
    """
    headers = {"User-Agent": DEFAULT_USER_AGENT}

    try:
        async with httpx.AsyncClient(
            timeout=httpx.Timeout(timeout),
            follow_redirects=True,
            max_redirects=10,
        ) as client:
            response = await client.get(url, headers=headers)
            response.raise_for_status()

        raw_bytes = response.content
        content_hash = hashlib.sha256(raw_bytes).hexdigest()
        content_length = len(raw_bytes)

        if previous_hash is None:
            return {
                "content_hash": content_hash,
                "content_length": content_length,
                "changes_detected": False,
                "diff_summary": None,
                "error_message": None,
            }

        changes_detected = content_hash != previous_hash
        diff_summary = None
        if changes_detected:
            current_text = response.text if previous_content is not None else None
            diff_summary = _build_diff_summary(
                previous_hash=previous_hash,
                new_hash=content_hash,
                content_length=content_length,
                previous_text=previous_content,
                current_text=current_text,
            )

        return {
            "content_hash": content_hash,
            "content_length": content_length,
            "changes_detected": changes_detected,
            "diff_summary": diff_summary,
            "error_message": None,
        }
    except httpx.HTTPStatusError as exc:
        logger.warning("Content check HTTP error for %s: %s", url, exc)
        return {
            "content_hash": None,
            "content_length": 0,
            "changes_detected": False,
            "diff_summary": None,
            "error_message": f"HTTP {exc.response.status_code} while fetching content",
        }
    except httpx.RequestError as exc:
        logger.warning("Content check request error for %s: %s", url, exc)
        return {
            "content_hash": None,
            "content_length": 0,
            "changes_detected": False,
            "diff_summary": None,
            "error_message": f"Request error: {exc}",
        }
    except Exception as exc:
        logger.exception("Unexpected error during content check for %s", url)
        return {
            "content_hash": None,
            "content_length": 0,
            "changes_detected": False,
            "diff_summary": None,
            "error_message": f"Unexpected error: {exc}",
        }
