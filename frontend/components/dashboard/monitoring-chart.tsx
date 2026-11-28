'use client';

import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { cn, formatDate, formatResponseTime } from '@/lib/utils';
import type { MonitoringHistoryPoint, TimeRange } from '@/lib/types';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

const TIME_RANGES: { value: TimeRange; label: string }[] = [
  { value: '1h', label: '1h' },
  { value: '24h', label: '24h' },
  { value: '7d', label: '7d' },
  { value: '30d', label: '30d' },
];

interface MonitoringChartProps {
  data: MonitoringHistoryPoint[];
  timeRange: TimeRange;
  onTimeRangeChange: (range: TimeRange) => void;
  loading?: boolean;
  title?: string;
  description?: string;
  className?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value?: number;
    payload?: MonitoringHistoryPoint;
  }>;
  label?: string;
}

function ResponseTimeTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  const responseTime = payload[0]?.value ?? point?.responseTime ?? 0;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs shadow-md">
      <p className="font-medium text-slate-900">
        {point?.timestamp ? formatDate(point.timestamp) : 'Sample'}
      </p>
      <div className="mt-1.5 space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500">Response Time:</span>
          <span className="font-semibold text-blue-600">
            {formatResponseTime(responseTime)}
          </span>
        </div>
        {point?.status && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-500">Status:</span>
            <span
              className={cn(
                'font-semibold capitalize',
                point.status === 'up' ? 'text-emerald-600' : 'text-rose-600'
              )}
            >
              {point.status}
            </span>
          </div>
        )}
        {typeof point?.statusCode === 'number' && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-500">HTTP Code:</span>
            <span className="font-mono font-medium text-slate-700">
              {point.statusCode}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function formatAxisLabel(timestamp: string, range: TimeRange): string {
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return timestamp;
  if (range === '1h' || range === '24h') {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function MonitoringChart({
  data,
  timeRange,
  onTimeRangeChange,
  loading = false,
  title = 'Response Time',
  description = 'Latency across monitoring intervals (ms)',
  className,
}: MonitoringChartProps) {
  const avgResponse =
    data.length > 0
      ? Math.round(
          data.reduce((sum, item) => sum + (item.responseTime || 0), 0) /
            data.length
        )
      : 0;

  return (
    <Card className={cn('border-slate-200 bg-white shadow-xs', className)}>
      <CardHeader className="flex flex-col gap-3 space-y-0 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <CardTitle className="text-base font-semibold text-slate-900">
              {title}
            </CardTitle>
            {data.length > 0 && !loading && (
              <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                Avg {formatResponseTime(avgResponse)}
              </span>
            )}
          </div>
          <CardDescription className="mt-1 text-xs text-slate-500">
            {description}
          </CardDescription>
        </div>

        <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          {TIME_RANGES.map((range) => (
            <Button
              key={range.value}
              type="button"
              variant={timeRange === range.value ? 'default' : 'ghost'}
              size="sm"
              onClick={() => onTimeRangeChange(range.value)}
              className={cn(
                'h-7 px-2.5 text-xs font-medium',
                timeRange === range.value
                  ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              {range.label}
            </Button>
          ))}
        </div>
      </CardHeader>

      <CardContent>
        {loading ? (
          <Skeleton className="h-[260px] w-full rounded-lg" />
        ) : data.length === 0 ? (
          <div className="flex h-[260px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 text-center">
            <p className="text-sm font-medium text-slate-700">
              No response time data available
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Checks will appear here once monitoring runs for this range.
            </p>
          </div>
        ) : (
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="timestamp"
                  tickFormatter={(val) => formatAxisLabel(val, timeRange)}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={24}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  unit="ms"
                />
                <Tooltip content={<ResponseTimeTooltip />} />
                <Line
                  type="monotone"
                  dataKey="responseTime"
                  stroke="#2563eb"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 5, fill: '#2563eb', stroke: '#fff', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default MonitoringChart;
