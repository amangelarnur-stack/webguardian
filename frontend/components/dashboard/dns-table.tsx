'use client';

import React, { useMemo, useState } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, Globe, Clock } from 'lucide-react';
import { cn, formatDate } from '@/lib/utils';
import type { DNSRecord } from '@/lib/types';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

type SortField = 'type' | 'name' | 'value' | 'ttl';
type SortDirection = 'asc' | 'desc';

interface DNSTableProps {
  records: DNSRecord[];
  lastCheckedAt?: string | null;
  loading?: boolean;
  className?: string;
}

const RECORD_TYPE_BADGE: Record<string, string> = {
  A: 'bg-blue-50 text-blue-700 border-blue-200',
  AAAA: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  CNAME: 'bg-violet-50 text-violet-700 border-violet-200',
  MX: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  TXT: 'bg-amber-50 text-amber-700 border-amber-200',
  NS: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function DNSTable({
  records,
  lastCheckedAt,
  loading = false,
  className,
}: DNSTableProps) {
  const [sortField, setSortField] = useState<SortField>('type');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const sortedRecords = useMemo(() => {
    return [...records].sort((a, b) => {
      const multiplier = sortDir === 'asc' ? 1 : -1;
      if (sortField === 'ttl') {
        return ((a.ttl ?? 0) - (b.ttl ?? 0)) * multiplier;
      }
      const valA = String(a[sortField] ?? '').toLowerCase();
      const valB = String(b[sortField] ?? '').toLowerCase();
      return valA.localeCompare(valB) * multiplier;
    });
  }, [records, sortField, sortDir]);

  const effectiveLastChecked =
    lastCheckedAt || records.find((r) => r.checkedAt)?.checkedAt;

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="ml-1.5 h-3.5 w-3.5 text-slate-400" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="ml-1.5 h-3.5 w-3.5 text-blue-600" />
    ) : (
      <ArrowDown className="ml-1.5 h-3.5 w-3.5 text-blue-600" />
    );
  };

  return (
    <Card className={cn('border-slate-200 bg-white shadow-xs', className)}>
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Globe className="h-4 w-4 text-blue-600" />
            DNS Records
          </CardTitle>
          <CardDescription className="mt-1 text-xs text-slate-500">
            Active DNS zone entries resolved for this domain
          </CardDescription>
        </div>

        {effectiveLastChecked && (
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            <span>Last checked: {formatDate(effectiveLastChecked)}</span>
          </div>
        )}
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-11 w-full rounded-md" />
            ))}
          </div>
        ) : sortedRecords.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 py-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              No DNS records recorded
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Trigger a check to resolve A, AAAA, CNAME, MX, and TXT records.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <Table>
              <TableHeader className="bg-slate-50/80">
                <TableRow>
                  <TableHead className="w-[110px]">
                    <button
                      type="button"
                      onClick={() => handleSort('type')}
                      className="inline-flex items-center text-xs font-semibold text-slate-600 hover:text-slate-900"
                    >
                      Type
                      {renderSortIcon('type')}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => handleSort('name')}
                      className="inline-flex items-center text-xs font-semibold text-slate-600 hover:text-slate-900"
                    >
                      Name
                      {renderSortIcon('name')}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => handleSort('value')}
                      className="inline-flex items-center text-xs font-semibold text-slate-600 hover:text-slate-900"
                    >
                      Value
                      {renderSortIcon('value')}
                    </button>
                  </TableHead>
                  <TableHead className="w-[100px] text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('ttl')}
                      className="inline-flex items-center justify-end text-xs font-semibold text-slate-600 hover:text-slate-900"
                    >
                      TTL
                      {renderSortIcon('ttl')}
                    </button>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedRecords.map((record, idx) => (
                  <TableRow
                    key={record.id ?? `${record.type}-${record.name}-${idx}`}
                    className="hover:bg-slate-50/70"
                  >
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn(
                          'font-mono text-[11px] font-semibold',
                          RECORD_TYPE_BADGE[
                            (record.type ?? record.record_type ?? 'UNKNOWN').toUpperCase()
                          ] ??
                            'bg-slate-100 text-slate-700 border-slate-200'
                        )}
                      >
                        {record.type ?? record.record_type ?? '—'}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-800">
                      {record.name}
                    </TableCell>
                    <TableCell className="max-w-md font-mono text-xs text-slate-600 break-all">
                      {record.value}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-500">
                      {typeof record.ttl === 'number' ? `${record.ttl}s` : '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default DNSTable;
