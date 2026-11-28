'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  BellOff,
  CheckCheck,
  AlertCircle,
  AlertTriangle,
  Info,
  Check,
  Filter,
} from 'lucide-react';
import { cn, formatDate } from '@/lib/utils';
import type { Notification, NotificationSeverity } from '@/lib/types';
import {
  useNotifications,
  useMarkAllAsRead,
  useMarkAsRead,
} from '@/lib/hooks/use-notifications';
import { useWebsites } from '@/lib/hooks/use-websites';
import { DashboardHeader } from '@/components/layout/dashboard-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

function getSeverityMeta(severity?: NotificationSeverity | string) {
  switch (severity?.toLowerCase()) {
    case 'critical':
    case 'error':
    case 'high':
      return {
        label: 'Critical',
        Icon: AlertCircle,
        iconBg: 'bg-rose-50 text-rose-600',
        badge: 'bg-rose-50 text-rose-700 border-rose-200',
      };
    case 'warning':
    case 'medium':
      return {
        label: 'Warning',
        Icon: AlertTriangle,
        iconBg: 'bg-amber-50 text-amber-600',
        badge: 'bg-amber-50 text-amber-700 border-amber-200',
      };
    default:
      return {
        label: 'Info',
        Icon: Info,
        iconBg: 'bg-blue-50 text-blue-600',
        badge: 'bg-blue-50 text-blue-700 border-blue-200',
      };
  }
}

export default function NotificationsPage() {
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [websiteFilter, setWebsiteFilter] = useState<string>('all');

  const { data: notificationsData, isLoading } = useNotifications();
  const { data: websitesData } = useWebsites();
  const markAsRead = useMarkAsRead();
  const markAllAsRead = useMarkAllAsRead();

  const notifications: Notification[] = useMemo(() => {
    return Array.isArray(notificationsData)
      ? notificationsData
      : notificationsData?.items ?? [];
  }, [notificationsData]);

  const websites = useMemo(() => {
    return Array.isArray(websitesData)
      ? websitesData
      : websitesData?.items ?? [];
  }, [websitesData]);

  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      const matchesSeverity =
        severityFilter === 'all' ||
        item.severity?.toLowerCase() === severityFilter.toLowerCase();
      const matchesWebsite =
        websiteFilter === 'all' || item.website_id === websiteFilter;
      return matchesSeverity && matchesWebsite;
    });
  }, [notifications, severityFilter, websiteFilter]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkRead = (id: string) => {
    markAsRead.mutate(id);
  };

  const handleMarkAllRead = () => {
    markAllAsRead.mutate();
  };

  return (
    <div className="space-y-6">
      <DashboardHeader
        title="Notifications"
        description="Alerts for downtime incidents, SSL expirations, DNS changes, and content modifications."
        breadcrumbs={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Notifications' },
        ]}
        action={
          unreadCount > 0 ? (
            <Button
              variant="outline"
              onClick={handleMarkAllRead}
              disabled={markAllAsRead.isPending}
            >
              <CheckCheck className="mr-2 h-4 w-4 text-blue-600" />
              Mark All as Read ({unreadCount})
            </Button>
          ) : undefined
        }
      />

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Bell className="h-4 w-4 text-blue-600" />
          <span>
            <strong className="text-slate-900">{unreadCount}</strong> unread
            notifications
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Filter className="h-4 w-4 text-slate-400" />
          <Select value={severityFilter} onValueChange={setSeverityFilter}>
            <SelectTrigger className="w-[155px]">
              <SelectValue placeholder="Severity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Severities</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
              <SelectItem value="warning">Warning</SelectItem>
              <SelectItem value="info">Info</SelectItem>
            </SelectContent>
          </Select>

          <Select value={websiteFilter} onValueChange={setWebsiteFilter}>
            <SelectTrigger className="w-[190px]">
              <SelectValue placeholder="All Websites" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Websites</SelectItem>
              {websites.map((site) => (
                <SelectItem key={site.id} value={site.id}>
                  {site.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Notification List */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : filteredNotifications.length === 0 ? (
        <Card className="border-slate-200 bg-white shadow-xs">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <BellOff className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900">
              {notifications.length === 0
                ? 'You are all caught up'
                : 'No notifications match your filters'}
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              {notifications.length === 0
                ? 'When an uptime incident, SSL warning, or DNS change occurs, it will appear here.'
                : 'Adjust your severity or website filters to see other notifications.'}
            </p>
            {(severityFilter !== 'all' || websiteFilter !== 'all') && (
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => {
                  setSeverityFilter('all');
                  setWebsiteFilter('all');
                }}
              >
                Clear Filters
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredNotifications.map((notification) => {
            const meta = getSeverityMeta(notification.severity);
            const SeverityIcon = meta.Icon;

            return (
              <Card
                key={notification.id}
                className={cn(
                  'border-slate-200 transition-colors shadow-xs',
                  notification.read
                    ? 'bg-white'
                    : 'bg-blue-50/35 border-blue-200'
                )}
              >
                <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={cn(
                        'mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                        meta.iconBg
                      )}
                    >
                      <SeverityIcon className="h-5 w-5" />
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {!(notification.is_read ?? notification.read) && (
                          <span className="h-2 w-2 rounded-full bg-blue-600" />
                        )}
                        <h3 className="text-sm font-semibold text-slate-900">
                          {notification.title}
                        </h3>
                        <Badge
                          variant="outline"
                          className={cn('text-[11px] font-medium', meta.badge)}
                        >
                          {meta.label}
                        </Badge>
                        {notification.website_id && (
                          <Link
                            href={`/websites/${notification.website_id}`}
                            className="text-xs font-medium text-blue-600 hover:underline"
                          >
                            {notification.website_name || 'View Website'}
                          </Link>
                        )}
                      </div>

                      <p className="text-sm text-slate-600">
                        {notification.message}
                      </p>

                      <p className="text-xs text-slate-400">
                        {formatDate(notification.created_at)}
                      </p>
                    </div>
                  </div>

                  {!(notification.is_read ?? notification.read) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleMarkRead(notification.id)}
                      disabled={markAsRead.isPending}
                      className="shrink-0 text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                    >
                      <Check className="mr-1.5 h-4 w-4" />
                      Mark as read
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
