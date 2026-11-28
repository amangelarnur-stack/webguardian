'use client';

import React, { useMemo, useState } from 'react';
import { Globe, Plus, Search, Filter } from 'lucide-react';
import { useWebsites } from '@/lib/hooks/use-websites';
import { DashboardHeader } from '@/components/layout/dashboard-header';
import { WebsiteCard } from '@/components/dashboard/website-card';
import { AddWebsiteDialog } from '@/components/dashboard/add-website-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export default function WebsitesPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [addDialogOpen, setAddDialogOpen] = useState(false);

  const { data, isLoading, refetch } = useWebsites();

  const websites = useMemo(() => {
    return Array.isArray(data) ? data : data?.items ?? [];
  }, [data]);

  const filteredWebsites = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return websites.filter((site) => {
      const matchesQuery =
        !query ||
        site.name.toLowerCase().includes(query) ||
        site.url.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === 'all' ||
        site.status?.toLowerCase() === statusFilter.toLowerCase();

      return matchesQuery && matchesStatus;
    });
  }, [websites, searchQuery, statusFilter]);

  return (
    <div className="space-y-6">
      <DashboardHeader
        title="Websites"
        description="Monitor availability, latency, SSL certificates, and DNS records for all your endpoints."
        breadcrumbs={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Websites' },
        ]}
        action={
          <Button
            onClick={() => setAddDialogOpen(true)}
            className="bg-blue-600 text-white hover:bg-blue-700 shadow-xs"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Website
          </Button>
        }
      />

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by website name or URL..."
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400 shrink-0" />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="up">Up</SelectItem>
              <SelectItem value="degraded">Degraded</SelectItem>
              <SelectItem value="down">Down</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Websites Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-9 w-9 rounded-lg" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-44" />
                  </div>
                </div>
                <Skeleton className="h-5 w-12 rounded-full" />
              </div>
              <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredWebsites.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-xs">
          {/* Illustration Prompt */}
          <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 ring-8 ring-blue-50/50">
            <Globe className="h-10 w-10" />
          </div>

          <h3 className="mt-6 text-lg font-semibold text-slate-900">
            {websites.length === 0
              ? 'No websites being monitored yet'
              : 'No websites match your filters'}
          </h3>
          <p className="mt-2 max-w-md text-sm text-slate-500">
            {websites.length === 0
              ? 'Add your first website to start tracking uptime, response latency, SSL certificate expiration, DNS changes, and content integrity.'
              : 'Try adjusting your search query or clearing the status filter to view your monitored websites.'}
          </p>

          <div className="mt-6 flex items-center gap-3">
            {websites.length === 0 ? (
              <Button
                onClick={() => setAddDialogOpen(true)}
                className="bg-blue-600 text-white hover:bg-blue-700"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Your First Website
              </Button>
            ) : (
              <Button
                variant="outline"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                }}
              >
                Reset Filters
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredWebsites.map((website) => (
            <WebsiteCard key={website.id} website={website} />
          ))}
        </div>
      )}

      <AddWebsiteDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        trigger={null}
        onSuccess={() => refetch?.()}
      />
    </div>
  );
}
