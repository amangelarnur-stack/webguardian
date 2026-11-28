'use client';

import React from 'react';
import Link from 'next/link';
import { Clock, Activity, ArrowUpRight, Globe } from 'lucide-react';
import { cn, formatDate, formatResponseTime, getStatusColor } from '@/lib/utils';
import type { Website } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface WebsiteCardProps {
  website: Website;
  className?: string;
}

function getRelativeTime(dateInput?: string | Date | null): string {
  if (!dateInput) return 'Never checked';
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return 'Unknown';

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'Just now';
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`;
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h ago`;
  return formatDate(date);
}

function getStatusBadgeStyles(status?: string) {
  switch (status?.toLowerCase()) {
    case 'up':
    case 'healthy':
    case 'online':
      return {
        dot: 'bg-emerald-500',
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        label: 'Up',
      };
    case 'down':
    case 'offline':
    case 'error':
      return {
        dot: 'bg-rose-500',
        badge: 'bg-rose-50 text-rose-700 border-rose-200',
        label: 'Down',
      };
    case 'degraded':
    case 'warning':
      return {
        dot: 'bg-amber-500',
        badge: 'bg-amber-50 text-amber-700 border-amber-200',
        label: 'Degraded',
      };
    default:
      return {
        dot: 'bg-slate-400',
        badge: 'bg-slate-100 text-slate-600 border-slate-200',
        label: status || 'Pending',
      };
  }
}

export function WebsiteCard({ website, className }: WebsiteCardProps) {
  const statusStyles = getStatusBadgeStyles(website.status);
  const statusColorClass = getStatusColor?.(website.status);
  const uptime =
    typeof website.uptimePercentage === 'number'
      ? `${website.uptimePercentage.toFixed(2)}%`
      : '—';

  return (
    <Link href={`/websites/${website.id}`} className="block group">
      <Card
        className={cn(
          'h-full border-slate-200 bg-white shadow-xs transition-all duration-150 group-hover:border-blue-300 group-hover:shadow-md',
          className
        )}
      >
        <CardContent className="p-5 flex flex-col justify-between h-full gap-4">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                <Globe className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      'inline-block h-2.5 w-2.5 shrink-0 rounded-full',
                      statusStyles.dot
                    )}
                  />
                  <h3 className="truncate text-sm font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                    {website.name}
                  </h3>
                </div>
                <p
                  className="mt-0.5 truncate text-xs text-slate-500"
                  title={website.url}
                >
                  {website.url}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <Badge
                variant="outline"
                className={cn(
                  'text-[11px] font-semibold px-2 py-0.5',
                  statusStyles.badge,
                  statusColorClass
                )}
              >
                {statusStyles.label}
              </Badge>
              <ArrowUpRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-blue-600" />
            </div>
          </div>

          {/* Metrics Footer */}
          <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3.5 text-xs">
            <div>
              <p className="text-slate-400 font-medium">Response</p>
              <p className="mt-0.5 font-semibold text-slate-800">
                {typeof website.lastResponseTime === 'number'
                  ? formatResponseTime(website.lastResponseTime)
                  : '—'}
              </p>
            </div>

            <div>
              <p className="text-slate-400 font-medium flex items-center gap-1">
                <Activity className="h-3 w-3" />
                Uptime
              </p>
              <p className="mt-0.5 font-semibold text-slate-800">{uptime}</p>
            </div>

            <div className="text-right">
              <p className="text-slate-400 font-medium inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Checked
              </p>
              <p className="mt-0.5 font-medium text-slate-600 truncate">
                {getRelativeTime(website.last_check_at)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export default WebsiteCard;
