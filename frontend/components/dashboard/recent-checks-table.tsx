'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Activity,
} from 'lucide-react';
import { cn, formatDate, formatResponseTime } from '@/lib/utils';
import type { MonitoringCheck } from '@/lib/types';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

interface RecentChecksTableProps {
  checks: MonitoringCheck[];
  loading?: boolean;
  pageSize?: number;
  showWebsiteColumn?: boolean;
  className?: string;
}

function getCheckStatusBadge(status?: string) {
  const normalized = status?.toLowerCase();
  if (normalized === 'success' || normalized === 'up' || normalized === 'ok') {
    return {
      label: 'Success',
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Icon: CheckCircle2,
    };
  }
  if (
    normalized === 'warning' ||
    normalized === 'degraded' ||
    normalized === 'slow'
  ) {
    return {
      label: 'Warning',
      classes: 'bg-amber-50 text-amber-700 border-amber-200',
      Icon: AlertTriangle,
    };
  }
  return {
    label: 'Failure',
    classes: 'bg-rose-50 text-rose-700 border-rose-200',
    Icon: XCircle,
  };
}

export function RecentChecksTable({
  checks,
  loading = false,
  pageSize = 10,
  showWebsiteColumn = true,
  className,
}: RecentChecksTableProps) {
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(checks.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const paginatedChecks = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return checks.slice(start, start + pageSize);
  }, [checks, safePage, pageSize]);

  if (loading) {
    return (
      <div className={cn('space-y-2', className)}>
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full rounded-md" />
        ))}
      </div>
    );
  }

  if (checks.length === 0) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 py-10 text-center',
          className
        )}
      >
        <Activity className="h-8 w-8 text-slate-300" />
        <p className="mt-2 text-sm font-medium text-slate-700">
          No monitoring checks yet
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Recent check results will appear here once websites are monitored.
        </p>
      </div>
    );
  }

  return (
    <div className={cn('space-y-3', className)}>
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <Table>
          <TableHeader className="bg-slate-50/80">
            <TableRow>
              {showWebsiteColumn && (
                <TableHead className="text-xs font-semibold text-slate-600">
                  Website
                </TableHead>
              )}
              <TableHead className="text-xs font-semibold text-slate-600">
                Type
              </TableHead>
              <TableHead className="text-xs font-semibold text-slate-600">
                Status
              </TableHead>
              <TableHead className="text-xs font-semibold text-slate-600">
                Response Time
              </TableHead>
              <TableHead className="text-right text-xs font-semibold text-slate-600">
                Checked At
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedChecks.map((check) => {
              const statusInfo = getCheckStatusBadge(check.status);
              const StatusIcon = statusInfo.Icon;

              return (
                <TableRow key={check.id} className="hover:bg-slate-50/70">
                  {showWebsiteColumn && (
                    <TableCell className="font-medium text-slate-900">
                      {check.websiteId ? (
                        <Link
                          href={`/websites/${check.websiteId}`}
                          className="hover:text-blue-600 hover:underline"
                        >
                          {check.websiteName || check.websiteUrl || check.websiteId}
                        </Link>
                      ) : (
                        <span>{check.websiteName || '—'}</span>
                      )}
                    </TableCell>
                  )}

                  <TableCell>
                    <Badge
                      variant="secondary"
                      className="bg-slate-100 text-slate-700 font-mono text-[11px] uppercase"
                    >
                      {check.type || 'HTTP'}
                    </Badge>
                  </TableCell>

                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn(
                        'inline-flex items-center gap-1 font-medium text-xs',
                        statusInfo.classes
                      )}
                    >
                      <StatusIcon className="h-3.5 w-3.5" />
                      {statusInfo.label}
                    </Badge>
                  </TableCell>

                  <TableCell className="font-mono text-xs text-slate-700">
                    {typeof check.responseTime === 'number'
                      ? formatResponseTime(check.responseTime)
                      : '—'}
                  </TableCell>

                  <TableCell className="text-right text-xs text-slate-500">
                    {formatDate(check.checkedAt)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-1 text-xs text-slate-500">
          <span>
            Showing {(safePage - 1) * pageSize + 1}–
            {Math.min(safePage * pageSize, checks.length)} of {checks.length}{' '}
            checks
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className="h-8 px-2.5"
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="sr-only">Previous page</span>
            </Button>
            <span className="px-2 font-medium text-slate-700">
              Page {safePage} of {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className="h-8 px-2.5"
            >
              <ChevronRight className="h-4 w-4" />
              <span className="sr-only">Next page</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default RecentChecksTable;
