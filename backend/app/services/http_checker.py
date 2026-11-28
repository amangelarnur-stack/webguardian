"""HTTP availability and performance checker service."""

from __future__ import annotations

import logging
import time
from typing import Any

import httpx

logger = logging.getLogger(__name__)

DEFAULT_USER_AGENT = "WebGuardian-Monitor/1.0 (+https://webguardian.local)"


async def check_http(url: str, timeout: float = 15.0) -> dict[str, Any]:
    """Perform an HTTP/HTTPS availability check against the target URL.

    Measures response latency, validates HTTP status codes (2xx/3xx considered up),
    and captures network or timeout errors without raising.

    Returns:
        Dictionary containing:
            - status_code (int | None)
            - response_time_ms (float)
            - is_up (bool)
            - error_message (str | None)
    """
    start_time = time.perf_counter()
    headers = {
        "User-Agent": DEFAULT_USER_AGENT,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    }

    try:
        async with httpx.AsyncClient(
            timeout=httpx.Timeout(timeout),
            follow_redirects=True,
            max_redirects=10,
        ) as client:
            response = await client.get(url, headers=headers)

        elapsed_ms = round((time.perf_counter() - start_time) * 1000.0, 2)
        status_code = response.status_code
        is_up = 200 <= status_code < 400
        error_message = None if is_up else f"HTTP {status_code} {response.reason_phrase}".strip()

        return {
            "status_code": status_code,
            "response_time_ms": elapsed_ms,
            "is_up": is_up,
            "error_message": error_message,
        }
    except httpx.TimeoutException as exc:
        elapsed_ms = round((time.perf_counter() - start_time) * 1000.0, 2)
        logger.warning("HTTP check timed out for %s: %s", url, exc)
        return {
            "status_code": None,
            "response_time_ms": elapsed_ms,
            "is_up": False,
            "error_message": f"Request timed out after {timeout}s",
        }
    except httpx.TooManyRedirects as exc:
        elapsed_ms = round((time.perf_counter() - start_time) * 1000.0, 2)
        logger.warning("HTTP check hit too many redirects for %s: %s", url, exc)
        return {
            "status_code": None,
            "response_time_ms": elapsed_ms,
            "is_up": False,
            "error_message": "Too many redirects",
        }
    except httpx.ConnectError as exc:
        elapsed_ms = round((time.perf_counter() - start_time) * 1000.0, 2)
        logger.warning("HTTP connection failed for %s: %s", url, exc)
        return {
            "status_code": None,
            "response_time_ms": elapsed_ms,
            "is_up": False,
            "error_message": f"Connection error: {exc}",
        }
    except httpx.HTTPError as exc:
        elapsed_ms = round((time.perf_counter() - start_time) * 1000.0, 2)
        logger.warning("HTTP error for %s: %s", url, exc)
        return {
            "status_code": None,
            "response_time_ms": elapsed_ms,
            "is_up": False,
            "error_message": f"HTTP client error: {exc}",
        }
    except Exception as exc:
        elapsed_ms = round((time.perf_counter() - start_time) * 1000.0, 2)
        logger.exception("Unexpected error during HTTP check for %s", url)
        return {
            "status_code": None,
            "response_time_ms": elapsed_ms,
            "is_up": False,
            "error_message": f"Unexpected error: {exc}",
        }
