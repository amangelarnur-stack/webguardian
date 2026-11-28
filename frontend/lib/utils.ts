import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { WebsiteStatus } from './types'

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

export function formatDate(
  date: string | number | Date | null | undefined,
  options: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }
): string {
  if (!date) return '—'
  const parsed = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(parsed.getTime())) return '—'

  return new Intl.DateTimeFormat('en-US', options).format(parsed)
}

export function formatRelativeTime(
  date: string | number | Date | null | undefined
): string {
  if (!date) return 'Never'
  const parsed = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(parsed.getTime())) return 'Never'

  const diffSeconds = Math.round((parsed.getTime() - Date.now()) / 1000)
  const absSeconds = Math.abs(diffSeconds)

  if (absSeconds < 10) return 'Just now'

  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

  if (absSeconds < 60) {
    return rtf.format(diffSeconds, 'second')
  }
  const diffMinutes = Math.round(diffSeconds / 60)
  if (Math.abs(diffMinutes) < 60) {
    return rtf.format(diffMinutes, 'minute')
  }
  const diffHours = Math.round(diffMinutes / 60)
  if (Math.abs(diffHours) < 24) {
    return rtf.format(diffHours, 'hour')
  }
  const diffDays = Math.round(diffHours / 24)
  if (Math.abs(diffDays) < 30) {
    return rtf.format(diffDays, 'day')
  }
  const diffMonths = Math.round(diffDays / 30)
  if (Math.abs(diffMonths) < 12) {
    return rtf.format(diffMonths, 'month')
  }
  const diffYears = Math.round(diffMonths / 12)
  return rtf.format(diffYears, 'year')
}

export function formatResponseTime(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || Number.isNaN(ms)) return '—'
  if (ms < 1000) {
    return `${Math.round(ms)} ms`
  }
  return `${(ms / 1000).toFixed(2)} s`
}

export function formatUptime(percentage: number | null | undefined): string {
  if (percentage === null || percentage === undefined || Number.isNaN(percentage)) {
    return '—'
  }
  const clamped = Math.max(0, Math.min(100, percentage))
  if (clamped === 100) return '100%'
  return `${clamped.toFixed(2)}%`
}

export function getStatusColor(status: WebsiteStatus | string): string {
  switch (status?.toLowerCase()) {
    case 'up':
    case 'healthy':
    case 'online':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200'
    case 'down':
    case 'offline':
    case 'error':
      return 'bg-rose-50 text-rose-700 border-rose-200'
    case 'degraded':
    case 'warning':
      return 'bg-amber-50 text-amber-700 border-amber-200'
    case 'paused':
      return 'bg-slate-100 text-slate-600 border-slate-200'
    case 'pending':
    default:
      return 'bg-blue-50 text-blue-700 border-blue-200'
  }
}

export type StatusIconName =
  | 'CheckCircle2'
  | 'XCircle'
  | 'AlertTriangle'
  | 'PauseCircle'
  | 'Clock'

export function getStatusIcon(status: WebsiteStatus | string): StatusIconName {
  switch (status?.toLowerCase()) {
    case 'up':
    case 'healthy':
    case 'online':
      return 'CheckCircle2'
    case 'down':
    case 'offline':
    case 'error':
      return 'XCircle'
    case 'degraded':
    case 'warning':
      return 'AlertTriangle'
    case 'paused':
      return 'PauseCircle'
    case 'pending':
    default:
      return 'Clock'
  }
}

export function truncateUrl(url: string, maxLength = 48): string {
  if (!url) return ''
  const cleaned = url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')
  if (cleaned.length <= maxLength) return cleaned
  return `${cleaned.slice(0, Math.max(1, maxLength - 1))}…`
}
