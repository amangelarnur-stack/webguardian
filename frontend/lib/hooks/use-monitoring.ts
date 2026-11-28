'use client'

import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryOptions,
} from '@tanstack/react-query'
import { api } from '@/lib/api'
import { websiteKeys } from './use-websites'
import type {
  ContentSnapshot,
  DashboardMonitoringOverview,
  DNSRecord,
  MonitoringCheck,
  MonitoringHistoryParams,
  MonitoringOverview,
  PaginatedResponse,
  PaginationParams,
  SSLCertificate,
  UptimePeriod,
  UptimeSeriesResponse,
} from '@/lib/types'

export const monitoringKeys = {
  all: ['monitoring'] as const,
  dashboardOverview: () => [...monitoringKeys.all, 'dashboard-overview'] as const,
  overview: (websiteId: string) =>
    [...monitoringKeys.all, 'overview', websiteId] as const,
  history: (websiteId: string, params?: MonitoringHistoryParams) =>
    [...monitoringKeys.all, 'history', websiteId, params ?? {}] as const,
  ssl: (websiteId: string) => [...monitoringKeys.all, 'ssl', websiteId] as const,
  dns: (websiteId: string) => [...monitoringKeys.all, 'dns', websiteId] as const,
  content: (websiteId: string, params?: PaginationParams) =>
    [...monitoringKeys.all, 'content', websiteId, params ?? {}] as const,
  uptime: (websiteId: string, period: UptimePeriod) =>
    [...monitoringKeys.all, 'uptime', websiteId, period] as const,
}

export function useDashboardMonitoringOverview(
  options?: Omit<
    UseQueryOptions<DashboardMonitoringOverview>,
    'queryKey' | 'queryFn'
  >
) {
  return useQuery({
    queryKey: monitoringKeys.dashboardOverview(),
    queryFn: () =>
      api.get<DashboardMonitoringOverview>('/monitoring/overview'),
    refetchInterval: 30_000,
    ...options,
  })
}

export function useMonitoringOverview(
  websiteId: string,
  options?: Omit<UseQueryOptions<MonitoringOverview>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: monitoringKeys.overview(websiteId),
    queryFn: () =>
      api.get<MonitoringOverview>(`/monitoring/websites/${websiteId}/overview`),
    refetchInterval: 30_000,
    enabled: Boolean(websiteId) && (options?.enabled ?? true),
    ...options,
  })
}

export function useMonitoringHistory(
  websiteId: string,
  params?: MonitoringHistoryParams,
  options?: Omit<
    UseQueryOptions<PaginatedResponse<MonitoringCheck>>,
    'queryKey' | 'queryFn'
  >
) {
  return useQuery({
    queryKey: monitoringKeys.history(websiteId, params),
    queryFn: () =>
      api.get<PaginatedResponse<MonitoringCheck>>(
        `/monitoring/websites/${websiteId}/history`,
        {
          params: params as Record<string, string | number | boolean | undefined>,
        }
      ),
    refetchInterval: 30_000,
    enabled: Boolean(websiteId) && (options?.enabled ?? true),
    ...options,
  })
}

export function useSSLCertificate(
  websiteId: string,
  options?: Omit<UseQueryOptions<SSLCertificate>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: monitoringKeys.ssl(websiteId),
    queryFn: () =>
      api.get<SSLCertificate>(`/monitoring/websites/${websiteId}/ssl`),
    enabled: Boolean(websiteId) && (options?.enabled ?? true),
    ...options,
  })
}

export function useDNSRecords(
  websiteId: string,
  options?: Omit<UseQueryOptions<DNSRecord[]>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: monitoringKeys.dns(websiteId),
    queryFn: () => api.get<DNSRecord[]>(`/monitoring/websites/${websiteId}/dns`),
    enabled: Boolean(websiteId) && (options?.enabled ?? true),
    ...options,
  })
}

export function useContentSnapshots(
  websiteId: string,
  params?: PaginationParams,
  options?: Omit<
    UseQueryOptions<PaginatedResponse<ContentSnapshot>>,
    'queryKey' | 'queryFn'
  >
) {
  return useQuery({
    queryKey: monitoringKeys.content(websiteId, params),
    queryFn: () =>
      api.get<PaginatedResponse<ContentSnapshot>>(
        `/monitoring/websites/${websiteId}/content`,
        {
          params: params as Record<string, string | number | boolean | undefined>,
        }
      ),
    enabled: Boolean(websiteId) && (options?.enabled ?? true),
    ...options,
  })
}

export function useUptimeData(
  websiteId: string,
  period: UptimePeriod = '24h',
  options?: Omit<UseQueryOptions<UptimeSeriesResponse>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: monitoringKeys.uptime(websiteId, period),
    queryFn: () =>
      api.get<UptimeSeriesResponse>(`/monitoring/websites/${websiteId}/uptime`, {
        params: { period },
      }),
    refetchInterval: 30_000,
    enabled: Boolean(websiteId) && (options?.enabled ?? true),
    ...options,
  })
}

export function useTriggerCheck(websiteId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () =>
      api.post<MonitoringCheck>(`/monitoring/websites/${websiteId}/check`),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: monitoringKeys.overview(websiteId),
      })
      queryClient.invalidateQueries({
        queryKey: [...monitoringKeys.all, 'history', websiteId],
      })
      queryClient.invalidateQueries({
        queryKey: [...monitoringKeys.all, 'uptime', websiteId],
      })
      queryClient.invalidateQueries({ queryKey: monitoringKeys.ssl(websiteId) })
      queryClient.invalidateQueries({ queryKey: monitoringKeys.dns(websiteId) })
      queryClient.invalidateQueries({
        queryKey: [...monitoringKeys.all, 'content', websiteId],
      })
      queryClient.invalidateQueries({ queryKey: websiteKeys.detail(websiteId) })
      queryClient.invalidateQueries({ queryKey: websiteKeys.lists() })
    },
  })
}
