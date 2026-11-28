'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Globe,
  CheckCircle2,
  AlertCircle,
  Gauge,
  Plus,
  ArrowRight,
  Activity,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useWebsites } from '@/lib/hooks/use-websites';
import { useDashboardMonitoringOverview } from '@/lib/hooks/use-monitoring';
import { formatResponseTime } from '@/lib/utils';
import { DashboardHeader } from '@/components/layout/dashboard-header';
import { StatsCard } from '@/components/dashboard/stats-card';
import { RecentChecksTable } from '@/components/dashboard/recent-checks-table';
import { AddWebsiteDialog } from '@/components/dashboard/add-website-dialog';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function DashboardPage() {
  const { user } = useAuth();
  const [addDialogOpen, setAddDialogOpen] = useState(false);

  const {
    data: overview,
    isLoading: overviewLoading,
    refetch: refetchOverview,
  } = useDashboardMonitoringOverview();

  const { data: websitesData, isLoading: websitesLoading } = useWebsites();

  const websites = Array.isArray(websitesData)
    ? websitesData
    : websitesData?.items ?? [];

  const totalWebsites = overview?.totalWebsites ?? websites.length;
  const websitesUp =
    overview?.websitesUp ??
    websites.filter((w) => w.status === 'up').length;
  const websitesDown =
    overview?.websitesDown ??
    websites.filter((w) => w.status === 'down').length;
  const websitesDegraded =
    overview?.websitesDegraded ??
    websites.filter((w) => w.status === 'degraded').length;
  const avgResponseTime = overview?.avgResponseTime ?? 0;

  const recentChecks = (overview?.recentChecks ?? []).slice(0, 10);

  const upPercent =
    totalWebsites > 0 ? Math.round((websitesUp / totalWebsites) * 100) : 0;
  const degradedPercent =
    totalWebsites > 0 ? Math.round((websitesDegraded / totalWebsites) * 100) : 0;
  const downPercent =
    totalWebsites > 0 ? Math.max(0, 100 - upPercent - degradedPercent) : 0;

  const loadingStats = overviewLoading && websitesLoading;

  return (
    <div className="space-y-6">
      <DashboardHeader
        title={`Welcome back${user?.name ? `, ${user.name.split(' ')[0]}` : ''}`}
        description="Here is the live health, uptime, and performance summary across your monitored sites."
        breadcrumbs={[{ label: 'Dashboard' }]}
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="outline" asChild>
              <Link href="/websites">
                View All Websites
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button
              onClick={() => setAddDialogOpen(true)}
              className="bg-blue-600 text-white hover:bg-blue-700 shadow-xs"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Website
            </Button>
          </div>
        }
      />

      {/* Overview Stats Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatsCard
          title="Total Websites"
          value={totalWebsites}
          icon={Globe}
          change={overview?.totalChange ?? undefined}
          loading={loadingStats}
          iconClassName="bg-blue-50 text-blue-600"
        />
        <StatsCard
          title="Websites Up"
          value={websitesUp}
          icon={CheckCircle2}
          change={overview?.upChange ?? undefined}
          loading={loadingStats}
          iconClassName="bg-emerald-50 text-emerald-600"
        />
        <StatsCard
          title="Websites Down"
          value={websitesDown}
          icon={AlertCircle}
          change={overview?.downChange ?? undefined}
          invertTrend
          loading={loadingStats}
          iconClassName="bg-rose-50 text-rose-600"
        />
        <StatsCard
          title="Avg Response Time"
          value={formatResponseTime(avgResponseTime)}
          icon={Gauge}
          change={overview?.responseTimeChange ?? undefined}
          invertTrend
          loading={loadingStats}
          iconClassName="bg-indigo-50 text-indigo-600"
        />
      </div>

      {/* Status Distribution + Quick Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="border-slate-200 bg-white shadow-xs lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Activity className="h-4 w-4 text-blue-600" />
              Status Distribution
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Real-time operational breakdown across all monitored endpoints
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loadingStats ? (
              <div className="space-y-4">
                <Skeleton className="h-4 w-full rounded-full" />
                <div className="grid grid-cols-3 gap-4">
                  <Skeleton className="h-14 w-full rounded-lg" />
                  <Skeleton className="h-14 w-full rounded-lg" />
                  <Skeleton className="h-14 w-full rounded-lg" />
                </div>
              </div>
            ) : totalWebsites === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No websites configured yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Add your first website to see live status distribution.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Segmented Status Bar */}
                <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
                  {upPercent > 0 && (
                    <div
                      className="bg-emerald-500 transition-all duration-300"
                      style={{ width: `${upPercent}%` }}
                      title={`Operational: ${upPercent}%`}
                    />
                  )}
                  {degradedPercent > 0 && (
                    <div
                      className="bg-amber-400 transition-all duration-300"
                      style={{ width: `${degradedPercent}%` }}
                      title={`Degraded: ${degradedPercent}%`}
                    />
                  )}
                  {downPercent > 0 && (
                    <div
                      className="bg-rose-500 transition-all duration-300"
                      style={{ width: `${downPercent}%` }}
                      title={`Down: ${downPercent}%`}
                    />
                  )}
                </div>

                {/* Legend Cards */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                      <span className="text-xs font-medium text-slate-600">
                        Operational
                      </span>
                    </div>
                    <span className="text-sm font-bold text-slate-900">
                      {websitesUp}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        ({upPercent}%)
                      </span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                      <span className="text-xs font-medium text-slate-600">
                        Degraded
                      </span>
                    </div>
                    <span className="text-sm font-bold text-slate-900">
                      {websitesDegraded}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        ({degradedPercent}%)
                      </span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                      <span className="text-xs font-medium text-slate-600">
                        Down
                      </span>
                    </div>
                    <span className="text-sm font-bold text-slate-900">
                      {websitesDown}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        ({downPercent}%)
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions Card */}
        <Card className="border-slate-200 bg-white shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold text-slate-900">
              Quick Actions
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Jump directly to common monitoring workflows
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <Button
              type="button"
              onClick={() => setAddDialogOpen(true)}
              className="w-full justify-start bg-blue-600 text-white hover:bg-blue-700"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add New Website
            </Button>
            <Button
              variant="outline"
              asChild
              className="w-full justify-between"
            >
              <Link href="/websites">
                <span>Browse All Websites</span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>
            </Button>
            <Button
              variant="outline"
              asChild
              className="w-full justify-between"
            >
              <Link href="/notifications">
                <span>Review Alerts & Incidents</span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Recent Monitoring Checks */}
      <Card className="border-slate-200 bg-white shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base font-semibold text-slate-900">
              Recent Monitoring Checks
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Last 10 HTTP, SSL, DNS, and content verification checks
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" asChild className="text-blue-600">
            <Link href="/websites">All Monitors</Link>
          </Button>
        </CardHeader>
        <CardContent>
          <RecentChecksTable
            checks={recentChecks}
            loading={overviewLoading}
            pageSize={10}
          />
        </CardContent>
      </Card>

      <AddWebsiteDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        trigger={null}
        onSuccess={() => refetchOverview?.()}
      />
    </div>
  );
}
