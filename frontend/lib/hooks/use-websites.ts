'use client'

import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryOptions,
} from '@tanstack/react-query'
import { api } from '@/lib/api'
import type {
  CreateWebsiteInput,
  PaginatedResponse,
  UpdateWebsiteInput,
  Website,
  WebsiteListParams,
} from '@/lib/types'

export const websiteKeys = {
  all: ['websites'] as const,
  lists: () => [...websiteKeys.all, 'list'] as const,
  list: (params?: WebsiteListParams) => [...websiteKeys.lists(), params ?? {}] as const,
  details: () => [...websiteKeys.all, 'detail'] as const,
  detail: (id: string) => [...websiteKeys.details(), id] as const,
}

export function useWebsites(
  params?: WebsiteListParams,
  options?: Omit<
    UseQueryOptions<PaginatedResponse<Website>>,
    'queryKey' | 'queryFn'
  >
) {
  return useQuery({
    queryKey: websiteKeys.list(params),
    queryFn: () =>
      api.get<PaginatedResponse<Website>>('/websites', {
        params: params as Record<string, string | number | boolean | undefined>,
      }),
    refetchInterval: 30_000,
    ...options,
  })
}

export function useWebsite(
  id: string,
  options?: Omit<UseQueryOptions<Website>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: websiteKeys.detail(id),
    queryFn: () => api.get<Website>(`/websites/${id}`),
    refetchInterval: 30_000,
    enabled: Boolean(id) && (options?.enabled ?? true),
    ...options,
  })
}

export function useCreateWebsite() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: CreateWebsiteInput) =>
      api.post<Website>('/websites', payload),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: websiteKeys.lists() })
      queryClient.setQueryData(websiteKeys.detail(created.id), created)
    },
  })
}

export function useUpdateWebsite() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateWebsiteInput }) =>
      api.put<Website>(`/websites/${id}`, data),
    onSuccess: (updated, { id }) => {
      queryClient.setQueryData(websiteKeys.detail(id), updated)
      queryClient.invalidateQueries({ queryKey: websiteKeys.lists() })
    },
  })
}

export function useDeleteWebsite() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => api.delete<void>(`/websites/${id}`),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: websiteKeys.detail(id) })
      queryClient.invalidateQueries({ queryKey: websiteKeys.lists() })
    },
  })
}
