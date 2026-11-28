"""SSL/TLS certificate inspection service."""

from __future__ import annotations

import asyncio
import logging
import ssl
from datetime import datetime, timezone
from typing import Any
from urllib.parse import urlparse

logger = logging.getLogger(__name__)


def _extract_host_and_port(target: str, default_port: int = 443) -> tuple[str, int]:
    """Normalize a hostname or URL into (hostname, port)."""
    cleaned = target.strip()
    if "://" in cleaned:
        parsed = urlparse(cleaned)
        host = parsed.hostname or cleaned
        port = parsed.port or default_port
        return host, port

    if ":" in cleaned and not cleaned.startswith("["):
        host_part, _, port_part = cleaned.rpartition(":")
        if port_part.isdigit():
            return host_part, int(port_part)

    return cleaned.rstrip("/"), default_port


def _format_name(dn_tuples: tuple[Any, ...] | None) -> str | None:
    """Format an OpenSSL subject/issuer tuple structure into a readable string."""
    if not dn_tuples:
        return None
    parts: list[str] = []
    for rdn in dn_tuples:
        for key, value in rdn:
            parts.append(f"{key}={value}")
    return ", ".join(parts) if parts else None


def _parse_ssl_time(time_str: str | None) -> datetime | None:
    """Parse an OpenSSL certificate timestamp string into a UTC datetime."""
    if not time_str:
        return None
    for fmt in ("%b %d %H:%M:%S %Y %Z", "%b  %d %H:%M:%S %Y %Z"):
        try:
            dt = datetime.strptime(time_str, fmt)
            return dt.replace(tzinfo=timezone.utc)
        except ValueError:
            continue
    return None


def _decode_der_certificate(der_bytes: bytes) -> dict[str, Any]:
    """Best-effort DER certificate parsing when verification failed."""
    try:
        from cryptography import x509

        cert = x509.load_der_x509_certificate(der_bytes)
        valid_from = getattr(cert, "not_valid_before_utc", None)
        if valid_from is None:
            valid_from = cert.not_valid_before.replace(tzinfo=timezone.utc)
        valid_until = getattr(cert, "not_valid_after_utc", None)
        if valid_until is None:
            valid_until = cert.not_valid_after.replace(tzinfo=timezone.utc)

        return {
            "issuer": cert.issuer.rfc4514_string(),
            "subject": cert.subject.rfc4514_string(),
            "valid_from": valid_from,
            "valid_until": valid_until,
            "serial_number": format(cert.serial_number, "X"),
        }
    except Exception:
        return {}


async def _fetch_peercert(
    host: str,
    port: int,
    verify: bool,
    timeout: float,
) -> tuple[dict[str, Any] | None, bytes | None]:
    """Open an async TLS connection and return (parsed_cert, der_cert)."""
    context = ssl.create_default_context()
    if not verify:
        context.check_hostname = False
        context.verify_mode = ssl.CERT_NONE

    conn = asyncio.open_connection(host=host, port=port, ssl=context, server_hostname=host)
    reader, writer = await asyncio.wait_for(conn, timeout=timeout)
    try:
        ssl_object = writer.get_extra_info("ssl_object")
        parsed_cert = writer.get_extra_info("peercert")
        der_cert = ssl_object.getpeercert(binary_form=True) if ssl_object else None
        return parsed_cert, der_cert
    finally:
        writer.close()
        try:
            await writer.wait_closed()
        except Exception:
            pass


async def check_ssl(hostname: str, port: int = 443, timeout: float = 10.0) -> dict[str, Any]:
    """Inspect the SSL/TLS certificate of a host.

    Returns:
        Dictionary containing:
            - issuer (str | None)
            - subject (str | None)
            - valid_from (datetime | None)
            - valid_until (datetime | None)
            - days_until_expiry (int | None)
            - is_valid (bool)
            - serial_number (str | None)
            - error_message (str | None)
    """
    host, target_port = _extract_host_and_port(hostname, port)
    now = datetime.now(timezone.utc)

    try:
        cert, _ = await _fetch_peercert(host, target_port, verify=True, timeout=timeout)
        if not cert:
            return {
                "issuer": None,
                "subject": None,
                "valid_from": None,
                "valid_until": None,
                "days_until_expiry": None,
                "is_valid": False,
                "serial_number": None,
                "error_message": "No peer certificate returned by server",
            }

        valid_from = _parse_ssl_time(cert.get("notBefore"))
        valid_until = _parse_ssl_time(cert.get("notAfter"))
        days_until_expiry = (
            (valid_until - now).days if valid_until is not None else None
        )
        within_validity = (
            valid_from is not None
            and valid_until is not None
            and valid_from <= now <= valid_until
        )

        return {
            "issuer": _format_name(cert.get("issuer")),
            "subject": _format_name(cert.get("subject")),
            "valid_from": valid_from,
            "valid_until": valid_until,
            "days_until_expiry": days_until_expiry,
            "is_valid": within_validity,
            "serial_number": cert.get("serialNumber"),
            "error_message": None if within_validity else "Certificate is outside validity period",
        }
    except ssl.SSLCertVerificationError as exc:
        logger.warning("SSL verification failed for %s:%s: %s", host, target_port, exc)
        # Attempt unverified handshake to extract certificate metadata for diagnostics
        metadata: dict[str, Any] = {}
        try:
            _, der_cert = await _fetch_peercert(host, target_port, verify=False, timeout=timeout)
            if der_cert:
                metadata = _decode_der_certificate(der_cert)
        except Exception:
            pass

        valid_until = metadata.get("valid_until")
        days_until_expiry = (valid_until - now).days if valid_until is not None else None

        return {
            "issuer": metadata.get("issuer"),
            "subject": metadata.get("subject"),
            "valid_from": metadata.get("valid_from"),
            "valid_until": valid_until,
            "days_until_expiry": days_until_expiry,
            "is_valid": False,
            "serial_number": metadata.get("serial_number"),
            "error_message": f"Certificate verification failed: {exc.verify_message or exc}",
        }
    except asyncio.TimeoutError:
        logger.warning("SSL check timed out for %s:%s", host, target_port)
        return {
            "issuer": None,
            "subject": None,
            "valid_from": None,
            "valid_until": None,
            "days_until_expiry": None,
            "is_valid": False,
            "serial_number": None,
            "error_message": f"SSL connection timed out after {timeout}s",
        }
    except (OSError, ssl.SSLError) as exc:
        logger.warning("SSL connection error for %s:%s: %s", host, target_port, exc)
        return {
            "issuer": None,
            "subject": None,
            "valid_from": None,
            "valid_until": None,
            "days_until_expiry": None,
            "is_valid": False,
            "serial_number": None,
            "error_message": f"SSL error: {exc}",
        }
    except Exception as exc:
        logger.exception("Unexpected error during SSL check for %s:%s", host, target_port)
        return {
            "issuer": None,
            "subject": None,
            "valid_from": None,
            "valid_until": None,
            "days_until_expiry": None,
            "is_valid": False,
            "serial_number": None,
            "error_message": f"Unexpected SSL error: {exc}",
        }
