'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  RefreshCw,
  ExternalLink,
  Trash2,
  Save,
  Loader2,
  FileDiff,
  CheckCircle2,
  AlertTriangle,
  Bell,
  ArrowLeft,
} from 'lucide-react';
import { api } from '@/lib/api';
import { cn, formatDate, formatResponseTime } from '@/lib/utils';
import type { TimeRange, AlertRule } from '@/lib/types';
import { useWebsite, useDeleteWebsite } from '@/lib/hooks/use-websites';
import {
  useMonitoringHistory,
  useSSLCertificate,
  useDNSRecords,
  useContentSnapshots,
  useUptimeData,
  useTriggerCheck,
} from '@/lib/hooks/use-monitoring';
import { useAlertRules } from '@/lib/hooks/use-notifications';
import { DashboardHeader } from '@/components/layout/dashboard-header';
import { MonitoringChart } from '@/components/dashboard/monitoring-chart';
import { UptimeChart } from '@/components/dashboard/uptime-chart';
import { SSLDetails } from '@/components/dashboard/ssl-details';
import { DNSTable } from '@/components/dashboard/dns-table';
import { RecentChecksTable } from '@/components/dashboard/recent-checks-table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export default function WebsiteDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const websiteId = params?.id;

  const [timeRange, setTimeRange] = useState<TimeRange>('24h');
  const [activeTab, setActiveTab] = useState('overview');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  // Settings form state
  const [editName, setEditName] = useState('');
  const [editInterval, setEditInterval] = useState('300');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState<string | null>(null);

  const {
    data: website,
    isLoading: websiteLoading,
    refetch: refetchWebsite,
  } = useWebsite(websiteId);
  const deleteWebsite = useDeleteWebsite();
  const triggerCheck = useTriggerCheck(websiteId);

  const { data: historyData, isLoading: historyLoading } =
    useMonitoringHistory(websiteId);
  const { data: uptimeData, isLoading: uptimeLoading } = useUptimeData(
    websiteId,
    timeRange
  );
  const { data: sslCert, isLoading: sslLoading } = useSSLCertificate(websiteId);
  const { data: dnsRecords, isLoading: dnsLoading } = useDNSRecords(websiteId);
  const { data: snapshots, isLoading: snapshotsLoading } =
    useContentSnapshots(websiteId);
  const { data: alertRulesData, refetch: refetchAlertRules } =
    useAlertRules(websiteId);

  useEffect(() => {
    if (website) {
      setEditName(website.name || '');
      setEditInterval(String(website.check_interval_seconds ?? 300));
    }
  }, [website]);

  const handleManualCheck = async () => {
    if (!websiteId) return;
    await triggerCheck.mutateAsync();
    refetchWebsite?.();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!websiteId) return;
    setSavingSettings(true);
    setSettingsMessage(null);
    try {
      await api.put(`/websites/${websiteId}`, {
        name: editName.trim(),
        check_interval_seconds: Number(editInterval),
      });
      await refetchWebsite?.();
      setSettingsMessage('Website settings updated successfully.');
    } catch (err) {
      setSettingsMessage(
        err instanceof Error ? err.message : 'Failed to save settings.'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleToggleAlertRule = async (rule: AlertRule) => {
    try {
      await api.put(`/alert-rules/${rule.id}`, {
        is_enabled: !rule.is_enabled,
      });
      refetchAlertRules?.();
    } catch {
      // Handled by API interceptor / hook state
    }
  };

  const handleDeleteWebsite = async () => {
    if (!websiteId) return;
    await deleteWebsite.mutateAsync(websiteId);
    setDeleteDialogOpen(false);
    router.push('/websites');
  };

  const historyPoints = (historyData?.items ?? []).map((check) => ({
    timestamp: check.checked_at ?? '',
    responseTime: check.response_time_ms ?? 0,
    status: check.status === 'success' ? 'up' : check.status,
    statusCode: check.status_code ?? undefined,
  }));
  const recentChecks = (historyData?.items ?? []).map((check) => ({
    ...check,
    type: check.check_type,
    responseTime: check.response_time_ms,
    checkedAt: check.checked_at,
  }));
  const uptimePoints = uptimeData?.data ?? [];
  const dnsList = dnsRecords ?? [];
  const snapshotList = snapshots?.items ?? [];
  const alertRules: AlertRule[] = alertRulesData ?? [];

  if (websiteLoading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-9 w-72" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Skeleton className="h-[340px] w-full rounded-xl" />
          <Skeleton className="h-[340px] w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (!website) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-center shadow-xs">
        <h2 className="text-lg font-semibold text-slate-900">
          Website not found
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          This monitor may have been removed or you do not have access to it.
        </p>
        <Button variant="outline" asChild className="mt-5">
          <Link href="/websites">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Websites
          </Link>
        </Button>
      </div>
    );
  }

  const isUp = website.status === 'up';

  return (
    <div className="space-y-6">
      <DashboardHeader
        title={website.name}
        description={website.url}
        breadcrumbs={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Websites', href: '/websites' },
          { label: website.name },
        ]}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <a href={website.url} target="_blank" rel="noopener noreferrer">
                Visit Site
                <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
              </a>
            </Button>
            <Button
              size="sm"
              onClick={handleManualCheck}
              disabled={triggerCheck.isPending}
              className="bg-blue-600 text-white hover:bg-blue-700"
            >
              <RefreshCw
                className={cn(
                  'mr-2 h-4 w-4',
                  triggerCheck.isPending && 'animate-spin'
                )}
              />
              {triggerCheck.isPending ? 'Checking...' : 'Run Check Now'}
            </Button>
          </div>
        }
      />

      {/* Quick Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="border-slate-200 bg-white shadow-xs">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">Current Status</p>
            <div className="mt-1.5 flex items-center gap-2">
              <Badge
                variant="outline"
                className={cn(
                  'font-semibold',
                  isUp
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : website.status === 'degraded'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                )}
              >
                {website.status?.toUpperCase() || 'PENDING'}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white shadow-xs">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">Response Time</p>
            <p className="mt-1.5 text-lg font-bold text-slate-900">
              {typeof website.lastResponseTime === 'number'
                ? formatResponseTime(website.lastResponseTime)
                : '—'}
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white shadow-xs">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">Uptime</p>
            <p className="mt-1.5 text-lg font-bold text-slate-900">
              {typeof website.uptimePercentage === 'number'
                ? `${website.uptimePercentage.toFixed(2)}%`
                : '—'}
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white shadow-xs">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-slate-500">Last Checked</p>
            <p className="mt-1.5 text-sm font-semibold text-slate-800 truncate">
              {website.last_check_at
                ? formatDate(website.last_check_at)
                : 'Not yet checked'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-white border border-slate-200 p-1">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="ssl">SSL</TabsTrigger>
          <TabsTrigger value="dns">DNS</TabsTrigger>
          <TabsTrigger value="content">Content</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <UptimeChart
              data={uptimePoints}
              timeRange={timeRange}
              onTimeRangeChange={setTimeRange}
              loading={uptimeLoading}
              overallUptime={website.uptimePercentage ?? undefined}
            />
            <MonitoringChart
              data={historyPoints}
              timeRange={timeRange}
              onTimeRangeChange={setTimeRange}
              loading={historyLoading}
            />
          </div>

          <Card className="border-slate-200 bg-white shadow-xs">
            <CardHeader>
              <CardTitle className="text-base font-semibold text-slate-900">
                Recent Checks
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Latest probe results for {website.name}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RecentChecksTable
                checks={recentChecks}
                loading={historyLoading}
                showWebsiteColumn={false}
                pageSize={8}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* SSL Tab */}
        <TabsContent value="ssl">
          <SSLDetails certificate={sslCert} loading={sslLoading} />
        </TabsContent>

        {/* DNS Tab */}
        <TabsContent value="dns">
          <DNSTable
            records={dnsList}
            lastCheckedAt={website.last_check_at}
            loading={dnsLoading}
          />
        </TabsContent>

        {/* Content Tab */}
        <TabsContent value="content">
          <Card className="border-slate-200 bg-white shadow-xs">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <FileDiff className="h-4 w-4 text-blue-600" />
                Content Snapshot History
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Track DOM hash changes, page size shifts, and unexpected content modifications
              </CardDescription>
            </CardHeader>
            <CardContent>
              {snapshotsLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full rounded-lg" />
                  ))}
                </div>
              ) : snapshotList.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 py-12 text-center">
                  <FileDiff className="h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm font-medium text-slate-700">
                    No content snapshots recorded
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Content fingerprints will be stored here after checks run.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {snapshotList.map((snapshot) => (
                    <div
                      key={snapshot.id}
                      className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          {snapshot.has_changes ? (
                            <Badge
                              variant="outline"
                              className="bg-amber-50 text-amber-700 border-amber-200"
                            >
                              <AlertTriangle className="mr-1 h-3 w-3" />
                              Content Changed
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="bg-emerald-50 text-emerald-700 border-emerald-200"
                            >
                              <CheckCircle2 className="mr-1 h-3 w-3" />
                              Unchanged
                            </Badge>
                          )}
                          <span className="text-xs text-slate-500">
                            {formatDate(snapshot.captured_at)}
                          </span>
                        </div>
                        <p className="font-mono text-xs text-slate-600">
                          Hash: {snapshot.content_hash}
                        </p>
                        {snapshot.diff_summary && (
                          <p className="text-xs text-slate-600">
                            {snapshot.diff_summary}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-4 text-xs text-slate-500 shrink-0">
                        {typeof snapshot.content_length === 'number' && (
                          <span>
                            Size:{' '}
                            <strong className="text-slate-800">
                              {(snapshot.content_length / 1024).toFixed(1)} KB
                            </strong>
                          </span>
                        )}
                        {typeof snapshot.status_code === 'number' && (
                          <span>
                            HTTP{' '}
                            <strong className="font-mono text-slate-800">
                              {snapshot.status_code}
                            </strong>
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-6">
          {/* General Monitor Settings */}
          <Card className="border-slate-200 bg-white shadow-xs">
            <CardHeader>
              <CardTitle className="text-base font-semibold text-slate-900">
                Monitor Configuration
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Update the website display name and check frequency
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveSettings} className="space-y-4 max-w-lg">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-site-name">Display Name</Label>
                  <Input
                    id="edit-site-name"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-site-interval">Check Interval</Label>
                  <Select value={editInterval} onValueChange={setEditInterval}>
                    <SelectTrigger id="edit-site-interval">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="60">Every 1 minute</SelectItem>
                      <SelectItem value="300">Every 5 minutes</SelectItem>
                      <SelectItem value="600">Every 10 minutes</SelectItem>
                      <SelectItem value="1800">Every 30 minutes</SelectItem>
                      <SelectItem value="3600">Every 1 hour</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {settingsMessage && (
                  <p className="text-xs font-medium text-blue-600">
                    {settingsMessage}
                  </p>
                )}

                <Button
                  type="submit"
                  disabled={savingSettings}
                  className="bg-blue-600 text-white hover:bg-blue-700"
                >
                  {savingSettings ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  Save Changes
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Alert Rules */}
          <Card className="border-slate-200 bg-white shadow-xs">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <Bell className="h-4 w-4 text-blue-600" />
                Alert Rules
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Control which conditions trigger alerts for this website
              </CardDescription>
            </CardHeader>
            <CardContent>
              {alertRules.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Default workspace alert rules apply to this monitor.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {alertRules.map((rule) => (
                    <div
                      key={rule.id}
                      className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          {rule.name || rule.condition_type}
                        </p>
                        <p className="text-xs text-slate-500">
                          {`Threshold: ${rule.threshold_value ?? 'Default'}`}
                        </p>
                      </div>
                      <Switch
                        checked={rule.is_enabled}
                        onCheckedChange={() => handleToggleAlertRule(rule)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Danger Zone */}
          <Card className="border-rose-200 bg-white shadow-xs">
            <CardHeader>
              <CardTitle className="text-base font-semibold text-rose-700">
                Danger Zone
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Permanently remove this website and all associated monitoring history
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                type="button"
                variant="destructive"
                onClick={() => setDeleteDialogOpen(true)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Website
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {website.name}?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. All uptime logs, SSL history, DNS
              records, and content snapshots for {website.url} will be permanently
              deleted.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={deleteWebsite.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteWebsite}
              disabled={deleteWebsite.isPending}
            >
              {deleteWebsite.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Delete Permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
