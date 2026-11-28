"""DNS record lookup and monitoring service."""

from __future__ import annotations

import asyncio
import logging
from typing import Any
from urllib.parse import urlparse

import dns.asyncresolver
import dns.exception
import dns.resolver

logger = logging.getLogger(__name__)

SUPPORTED_RECORD_TYPES: tuple[str, ...] = ("A", "AAAA", "MX", "TXT", "NS", "CNAME", "SOA")


def _normalize_hostname(target: str) -> str:
    """Extract a clean domain hostname from a URL or host string."""
    cleaned = target.strip()
    if "://" in cleaned:
        parsed = urlparse(cleaned)
        cleaned = parsed.hostname or cleaned
    elif "/" in cleaned:
        cleaned = cleaned.split("/", 1)[0]

    if ":" in cleaned and not cleaned.startswith("["):
        cleaned = cleaned.rsplit(":", 1)[0]

    return cleaned.strip(".")


def _format_rdata(record_type: str, rdata: Any) -> str:
    """Format a dnspython rdata object into a clean string representation."""
    if record_type == "MX":
        return f"{rdata.preference} {str(rdata.exchange).rstrip('.')}"
    if record_type in ("NS", "CNAME"):
        return str(rdata.target).rstrip(".")
    if record_type == "TXT":
        chunks = [
            part.decode("utf-8", errors="replace") if isinstance(part, bytes) else str(part)
            for part in getattr(rdata, "strings", ())
        ]
        return "".join(chunks) if chunks else rdata.to_text().strip('"')
    if record_type == "SOA":
        mname = str(rdata.mname).rstrip(".")
        rname = str(rdata.rname).rstrip(".")
        return (
            f"{mname} {rname} {rdata.serial} "
            f"{rdata.refresh} {rdata.retry} {rdata.expire} {rdata.minimum}"
        )
    return rdata.to_text()


async def _query_record_type(
    resolver: dns.asyncresolver.Resolver,
    hostname: str,
    record_type: str,
) -> list[dict[str, Any]]:
    """Query a single DNS record type and return formatted record dicts."""
    records: list[dict[str, Any]] = []
    try:
        answer = await resolver.resolve(hostname, record_type)
        ttl = int(answer.rrset.ttl) if answer.rrset is not None else 0
        for rdata in answer:
            records.append(
                {
                    "type": record_type,
                    "name": hostname,
                    "value": _format_rdata(record_type, rdata),
                    "ttl": ttl,
                }
            )
    except (dns.resolver.NoAnswer, dns.resolver.NXDOMAIN, dns.resolver.NoNameservers):
        # Absence of a particular record type is normal for many domains
        pass
    except dns.exception.Timeout:
        logger.warning("DNS query timed out for %s (%s)", hostname, record_type)
    except dns.exception.DNSException as exc:
        logger.warning("DNS query error for %s (%s): %s", hostname, record_type, exc)
    except Exception as exc:
        logger.exception("Unexpected error querying %s (%s): %s", hostname, record_type, exc)

    return records


async def check_dns(
    hostname: str,
    record_types: list[str] | tuple[str, ...] = SUPPORTED_RECORD_TYPES,
    timeout: float = 5.0,
) -> list[dict[str, Any]]:
    """Query DNS records (A, AAAA, MX, TXT, NS, CNAME, SOA) for a hostname.

    Returns:
        List of dicts each containing:
            - type (str)
            - name (str)
            - value (str)
            - ttl (int)
    """
    normalized_host = _normalize_hostname(hostname)
    if not normalized_host:
        return []

    resolver = dns.asyncresolver.Resolver()
    resolver.timeout = timeout
    resolver.lifetime = timeout

    tasks = [
        _query_record_type(resolver, normalized_host, rtype.upper())
        for rtype in record_types
    ]
    results = await asyncio.gather(*tasks)

    all_records: list[dict[str, Any]] = []
    for batch in results:
        all_records.extend(batch)

    return all_records
