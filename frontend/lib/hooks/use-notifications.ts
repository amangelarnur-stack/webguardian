'use client'

import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryOptions,
} from '@tanstack/react-query'
import { api } from '@/lib/api'
import type {
  AlertRule,
  CreateAlertRuleInput,
  Notification,
  NotificationListParams,
  PaginatedResponse,
} from '@/lib/types'

export const notificationKeys = {
  all: ['notifications'] as const,
  lists: () => [...notificationKeys.all, 'list'] as const,
  list: (params?: NotificationListParams) =>
    [...notificationKeys.lists(), params ?? {}] as const,
  alertRules: (websiteId?: string) =>
    [...notificationKeys.all, 'alert-rules', websiteId ?? 'all'] as const,
}

export function useNotifications(
  params?: NotificationListParams,
  options?: Omit<
    UseQueryOptions<PaginatedResponse<Notification>>,
    'queryKey' | 'queryFn'
  >
) {
  return useQuery({
    queryKey: notificationKeys.list(params),
    queryFn: () =>
      api.get<PaginatedResponse<Notification>>('/notifications', {
        params: params as Record<string, string | number | boolean | undefined>,
      }),
    ...options,
  })
}

export function useMarkAsRead() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (notificationId: string) =>
      api.post<Notification>(`/notifications/${notificationId}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.lists() })
    },
  })
}

export function useMarkAllAsRead() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => api.post<void>('/notifications/read-all'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.lists() })
    },
  })
}

export function useAlertRules(
  websiteId?: string,
  options?: Omit<UseQueryOptions<AlertRule[]>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: notificationKeys.alertRules(websiteId),
    queryFn: () =>
      api.get<AlertRule[]>('/alert-rules', {
        params: websiteId ? { website_id: websiteId } : undefined,
      }),
    ...options,
  })
}

export function useCreateAlertRule() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: CreateAlertRuleInput) =>
      api.post<AlertRule>('/alert-rules', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [...notificationKeys.all, 'alert-rules'],
      })
    },
  })
}
