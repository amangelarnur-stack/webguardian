'use client';

import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  change?: number;
  changeLabel?: string;
  /** Set true when lower values are better (e.g. response time, downtime) */
  invertTrend?: boolean;
  iconClassName?: string;
  loading?: boolean;
  className?: string;
}

export function StatsCard({
  title,
  value,
  icon: Icon,
  change,
  changeLabel = 'vs last 24h',
  invertTrend = false,
  iconClassName,
  loading = false,
  className,
}: StatsCardProps) {
  if (loading) {
    return (
      <Card className={cn('border-slate-200 bg-white shadow-xs', className)}>
        <CardContent className="p-5">
          <div className="flex items-start justify-between">
            <div className="space-y-2.5 flex-1">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-3.5 w-32" />
            </div>
            <Skeleton className="h-10 w-10 rounded-lg" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const hasChange = typeof change === 'number' && !Number.isNaN(change);
  const isNeutral = !hasChange || change === 0;
  const isPositiveValue = (change ?? 0) > 0;
  const isGoodTrend = invertTrend ? !isPositiveValue : isPositiveValue;

  return (
    <Card
      className={cn(
        'border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-sm',
        className
      )}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <p className="text-sm font-medium text-slate-500 truncate">{title}</p>
            <p className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {value}
            </p>
            {hasChange && (
              <div className="flex items-center gap-1.5 pt-0.5 text-xs">
                {isNeutral ? (
                  <span className="inline-flex items-center gap-0.5 font-medium text-slate-500">
                    <Minus className="h-3.5 w-3.5" />
                    0%
                  </span>
                ) : (
                  <span
                    className={cn(
                      'inline-flex items-center gap-0.5 font-semibold',
                      isGoodTrend ? 'text-emerald-600' : 'text-rose-600'
                    )}
                  >
                    {isPositiveValue ? (
                      <TrendingUp className="h-3.5 w-3.5" />
                    ) : (
                      <TrendingDown className="h-3.5 w-3.5" />
                    )}
                    {isPositiveValue ? `+${change}%` : `${change}%`}
                  </span>
                )}
                <span className="text-slate-400">{changeLabel}</span>
              </div>
            )}
          </div>

          <div
            className={cn(
              'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600',
              iconClassName
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default StatsCard;
