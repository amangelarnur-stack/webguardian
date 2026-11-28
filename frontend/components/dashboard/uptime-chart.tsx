'use client';

import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { cn, formatDate } from '@/lib/utils';
import type { TimeRange, UptimeDataPoint } from '@/lib/types';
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

interface UptimeChartProps {
  data: UptimeDataPoint[];
  timeRange: TimeRange;
  onTimeRangeChange: (range: TimeRange) => void;
  loading?: boolean;
  overallUptime?: number;
  className?: string;
}

interface NormalizedUptimePoint {
  timestamp: string;
  uptimePercent: number;
  downtimePercent: number;
}

function UptimeTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: NormalizedUptimePoint }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs shadow-md">
      <p className="font-medium text-slate-900">{formatDate(point.timestamp)}</p>
      <div className="mt-1.5 space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-500">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Uptime:
          </span>
          <span className="font-semibold text-emerald-600">
            {point.uptimePercent.toFixed(2)}%
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-500">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            Downtime:
          </span>
          <span className="font-semibold text-rose-600">
            {point.downtimePercent.toFixed(2)}%
          </span>
        </div>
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

export function UptimeChart({
  data,
  timeRange,
  onTimeRangeChange,
  loading = false,
  overallUptime,
  className,
}: UptimeChartProps) {
  const chartData = useMemo<NormalizedUptimePoint[]>(() => {
    return data.map((point) => {
      const up =
        typeof point.uptime === 'number'
          ? Math.max(0, Math.min(100, point.uptime))
          : point.status === 'down'
          ? 0
          : 100;
      const down =
        typeof point.downtime === 'number'
          ? Math.max(0, Math.min(100, point.downtime))
          : Number((100 - up).toFixed(2));
      return {
        timestamp: point.timestamp,
        uptimePercent: up,
        downtimePercent: down,
      };
    });
  }, [data]);

  const computedUptime = useMemo(() => {
    if (typeof overallUptime === 'number') return overallUptime;
    if (chartData.length === 0) return 0;
    return (
      chartData.reduce((acc, p) => acc + p.uptimePercent, 0) / chartData.length
    );
  }, [chartData, overallUptime]);

  return (
    <Card className={cn('border-slate-200 bg-white shadow-xs', className)}>
      <CardHeader className="flex flex-col gap-3 space-y-0 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <CardTitle className="text-base font-semibold text-slate-900">
              Uptime & Availability
            </CardTitle>
            {!loading && chartData.length > 0 && (
              <span
                className={cn(
                  'rounded-md px-2 py-0.5 text-xs font-semibold',
                  computedUptime >= 99
                    ? 'bg-emerald-50 text-emerald-700'
                    : computedUptime >= 95
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-rose-50 text-rose-700'
                )}
              >
                {computedUptime.toFixed(2)}% Up
              </span>
            )}
          </div>
          <CardDescription className="mt-1 text-xs text-slate-500">
            Availability percentage over time (green = up, red = down)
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
        ) : chartData.length === 0 ? (
          <div className="flex h-[260px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 text-center">
            <p className="text-sm font-medium text-slate-700">
              No uptime history available
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Uptime metrics will populate as scheduled checks complete.
            </p>
          </div>
        ) : (
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="uptimeGreen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.05} />
                  </linearGradient>
                  <linearGradient id="downtimeRed" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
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
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <Tooltip content={<UptimeTooltip />} />
                <Area
                  type="monotone"
                  dataKey="uptimePercent"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#uptimeGreen)"
                />
                <Area
                  type="monotone"
                  dataKey="downtimePercent"
                  stroke="#ef4444"
                  strokeWidth={1.5}
                  fill="url(#downtimeRed)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default UptimeChart;
