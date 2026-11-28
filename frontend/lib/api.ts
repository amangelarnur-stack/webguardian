import type { ApiErrorData } from './types'

const DEFAULT_API_URL = 'http://localhost:8000/api'
const ACCESS_TOKEN_KEY = 'webguardian_access_token'
const REFRESH_TOKEN_KEY = 'webguardian_refresh_token'

export function getApiBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_API_URL?.trim()
  const base = envUrl && envUrl.length > 0 ? envUrl : DEFAULT_API_URL
  return base.replace(/\/+$/, '')
}

export class ApiError extends Error {
  public readonly status: number
  public readonly code?: string
  public readonly details?: unknown
  public readonly data?: ApiErrorData

  constructor(
    message: string,
    status: number,
    options?: {
      code?: string
      details?: unknown
      data?: ApiErrorData
    }
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = options?.code
    this.details = options?.details
    this.data = options?.data
    Object.setPrototypeOf(this, ApiError.prototype)
  }

  static isApiError(error: unknown): error is ApiError {
    return error instanceof ApiError
  }
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(ACCESS_TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, token)
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function removeToken(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY)
    window.localStorage.removeItem(REFRESH_TOKEN_KEY)
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(REFRESH_TOKEN_KEY)
  } catch {
    return null
  }
}

export function setRefreshToken(token: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(REFRESH_TOKEN_KEY, token)
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export interface RequestOptions extends Omit<RequestInit, 'body' | 'method'> {
  params?: Record<string, string | number | boolean | null | undefined>
  skipAuth?: boolean
}

function buildUrl(
  path: string,
  params?: Record<string, string | number | boolean | null | undefined>
): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const baseUrl = getApiBaseUrl()
  const fullUrl = path.startsWith('http://') || path.startsWith('https://')
    ? path
    : `${baseUrl}${normalizedPath}`

  if (!params) return fullUrl

  const searchParams = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, String(value))
    }
  }

  const queryString = searchParams.toString()
  if (!queryString) return fullUrl
  return `${fullUrl}${fullUrl.includes('?') ? '&' : '?'}${queryString}`
}

function extractErrorMessage(data: ApiErrorData | string | null, fallback: string): string {
  if (!data) return fallback
  if (typeof data === 'string') return data || fallback
  if (typeof data.message === 'string' && data.message.trim().length > 0) {
    return data.message
  }
  if (typeof data.detail === 'string' && data.detail.trim().length > 0) {
    return data.detail
  }
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    return data.detail.map((item) => item.msg).join(', ')
  }
  if (data.errors) {
    const firstField = Object.values(data.errors)[0]
    if (Array.isArray(firstField) && firstField.length > 0) {
      return firstField[0]
    }
  }
  return fallback
}

async function request<T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
  options: RequestOptions = {}
): Promise<T> {
  const { params, skipAuth = false, headers: customHeaders, ...fetchOptions } = options
  const url = buildUrl(path, params)

  const headers = new Headers(customHeaders)
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json')
  }

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  if (body !== undefined && !isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  if (!skipAuth) {
    const token = getToken()
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
  }

  let response: Response
  try {
    response = await fetch(url, {
      ...fetchOptions,
      method,
      headers,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? (body as FormData)
            : JSON.stringify(body),
    })
  } catch (error) {
    throw new ApiError(
      error instanceof Error ? error.message : 'Network request failed',
      0,
      { code: 'NETWORK_ERROR', details: error }
    )
  }

  if (response.status === 204) {
    return undefined as T
  }

  const contentType = response.headers.get('content-type') || ''
  let parsedBody: unknown = null

  if (contentType.includes('application/json')) {
    try {
      parsedBody = await response.json()
    } catch {
      parsedBody = null
    }
  } else {
    try {
      const text = await response.text()
      parsedBody = text || null
    } catch {
      parsedBody = null
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !skipAuth) {
      removeToken()
    }

    const errorData =
      typeof parsedBody === 'object' && parsedBody !== null
        ? (parsedBody as ApiErrorData)
        : null
    const message = extractErrorMessage(
      errorData ?? (typeof parsedBody === 'string' ? parsedBody : null),
      response.statusText || `Request failed with status ${response.status}`
    )

    throw new ApiError(message, response.status, {
      code: errorData?.code,
      details: errorData?.errors ?? errorData?.detail,
      data: errorData ?? undefined,
    })
  }

  return parsedBody as T
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) =>
    request<T>('GET', path, undefined, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>('POST', path, body, options),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>('PUT', path, body, options),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>('PATCH', path, body, options),
  delete: <T>(path: string, options?: RequestOptions) =>
    request<T>('DELETE', path, undefined, options),
}
