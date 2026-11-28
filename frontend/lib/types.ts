export type UserRole = 'admin' | 'member' | 'viewer'

export interface User {
  id: string
  email: string
  name: string
  avatar_url?: string | null
  avatarUrl?: string | null
  role: UserRole
  is_active: boolean
  email_verified?: boolean
  created_at: string
  updated_at: string
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
}

export interface AuthTokens {
  access_token: string
  refresh_token?: string
  token_type?: string
  expires_in?: number
}

export interface AuthResponse extends AuthTokens {
  user?: User
}

export type WebsiteStatus = 'up' | 'down' | 'degraded' | 'paused' | 'pending'

export type TimeRange = '1h' | '24h' | '7d' | '30d' | '90d'
export type UptimePeriod = TimeRange

export interface Website {
  id: string
  user_id?: string
  name: string
  url: string
  status: WebsiteStatus
  check_interval_seconds?: number
  timeout?: number
  expected_status_codes?: number[]
  is_active?: boolean
  is_paused?: boolean
  ssl_monitoring_enabled?: boolean
  dns_monitoring_enabled?: boolean
  content_monitoring_enabled?: boolean
  uptime_percentage?: number | null
  uptimePercentage?: number | null
  avg_response_time?: number | null
  last_response_time?: number | null
  lastResponseTime?: number | null
  last_status_code?: number | null
  last_check_at?: string | null
  tags?: string[]
  created_at?: string
  updated_at?: string
}

export interface CreateWebsiteInput {
  name: string
  url: string
  check_interval_seconds?: number
  timeout?: number
  expected_status_codes?: number[]
  ssl_monitoring_enabled?: boolean
  dns_monitoring_enabled?: boolean
  content_monitoring_enabled?: boolean
  tags?: string[]
}

export interface UpdateWebsiteInput {
  name?: string
  url?: string
  check_interval_seconds?: number
  timeout?: number
  expected_status_codes?: number[]
  is_active?: boolean
  is_paused?: boolean
  ssl_monitoring_enabled?: boolean
  dns_monitoring_enabled?: boolean
  content_monitoring_enabled?: boolean
  tags?: string[]
}

export type CheckType = 'http' | 'ssl' | 'dns' | 'content'

export interface MonitoringCheck {
  id: string
  website_id?: string
  websiteId?: string
  websiteName?: string
  websiteUrl?: string
  check_type?: CheckType
  type?: CheckType | string
  status: WebsiteStatus | string
  status_code?: number | null
  statusCode?: number | null
  response_time_ms?: number | null
  responseTime?: number | null
  dns_lookup_ms?: number | null
  tls_handshake_ms?: number | null
  ttfb_ms?: number | null
  region?: string | null
  error_message?: string | null
  headers?: Record<string, string> | null
  checked_at?: string
  checkedAt?: string
}

export interface MonitoringHistoryPoint {
  timestamp: string
  responseTime: number
  status?: WebsiteStatus | string
  statusCode?: number
}

export interface MonitoringOverview {
  website_id: string
  current_status: WebsiteStatus
  uptime_24h: number
  uptime_7d: number
  uptime_30d: number
  avg_response_time_24h: number | null
  p95_response_time_24h?: number | null
  total_checks_24h: number
  failed_checks_24h: number
  incidents_30d: number
  last_check: MonitoringCheck | null
  ssl_status?: {
    is_valid: boolean
    days_until_expiry: number
    expires_at: string
  } | null
}

export interface DashboardMonitoringOverview {
  totalWebsites: number
  websitesUp: number
  websitesDown: number
  websitesDegraded: number
  avgResponseTime: number
  recentChecks: MonitoringCheck[]
  totalChange?: number | null
  upChange?: number | null
  downChange?: number | null
  responseTimeChange?: number | null
}

export interface SSLChainLink {
  subject: string
  issuer: string
  validTo?: string
}

export interface SSLCertificate {
  id?: string
  website_id?: string
  issuer: string
  subject: string
  serial_number?: string | null
  serialNumber?: string | null
  valid_from?: string
  validFrom?: string
  valid_to?: string
  validTo?: string
  days_until_expiry?: number
  daysUntilExpiry?: number
  is_valid?: boolean
  valid?: boolean
  is_expired?: boolean
  protocol?: string | null
  cipher_suite?: string | null
  subject_alt_names?: string[]
  fingerprint_sha256?: string | null
  chain?: SSLChainLink[]
  error_message?: string | null
  checked_at?: string
}

export type DNSRecordType = 'A' | 'AAAA' | 'CNAME' | 'MX' | 'TXT' | 'NS' | 'SOA' | 'CAA'

export interface DNSRecord {
  id?: string
  website_id?: string
  record_type?: DNSRecordType | string
  type?: DNSRecordType | string
  name: string
  value: string
  ttl: number
  priority?: number | null
  has_changed?: boolean
  previous_value?: string | null
  checked_at?: string
  checkedAt?: string
}

export interface ContentSnapshot {
  id: string
  website_id: string
  content_hash: string
  title?: string | null
  content_length: number
  status_code: number
  has_changes: boolean
  diff_summary?: string | null
  diff_percentage?: number | null
  captured_at: string
}

export interface UptimeDataPoint {
  timestamp: string
  uptime?: number
  downtime?: number
  status?: WebsiteStatus | string
  uptime_percentage?: number
  avg_response_time_ms?: number | null
  min_response_time_ms?: number | null
  max_response_time_ms?: number | null
  total_checks?: number
  successful_checks?: number
  failed_checks?: number
}

export interface UptimeSeriesResponse {
  website_id: string
  period: UptimePeriod
  overall_uptime: number
  avg_response_time_ms: number | null
  data: UptimeDataPoint[]
}

export type AlertConditionType =
  | 'status_down'
  | 'status_degraded'
  | 'response_time_threshold'
  | 'ssl_expiry'
  | 'dns_change'
  | 'content_change'

export type NotificationChannel = 'email' | 'webhook' | 'slack' | 'discord' | 'in_app'

export interface AlertRule {
  id: string
  user_id: string
  website_id: string | null
  name: string
  condition_type: AlertConditionType
  threshold_value?: number | null
  consecutive_failures: number
  channels: NotificationChannel[]
  webhook_url?: string | null
  is_enabled: boolean
  cooldown_minutes: number
  last_triggered_at: string | null
  created_at: string
  updated_at: string
}

export interface CreateAlertRuleInput {
  website_id?: string | null
  name: string
  condition_type: AlertConditionType
  threshold_value?: number | null
  consecutive_failures?: number
  channels: NotificationChannel[]
  webhook_url?: string | null
  is_enabled?: boolean
  cooldown_minutes?: number
}

export type NotificationSeverity = 'info' | 'warning' | 'critical' | 'resolved'

export interface Notification {
  id: string
  user_id?: string
  website_id?: string | null
  website_name?: string | null
  alert_rule_id?: string | null
  title: string
  message: string
  severity: NotificationSeverity
  channel: NotificationChannel
  is_read?: boolean
  read?: boolean
  read_at?: string | null
  metadata?: Record<string, unknown> | null
  created_at: string
}

export interface PaginationParams {
  page?: number
  page_size?: number
  limit?: number
  offset?: number
  sort_by?: string
  sort_order?: 'asc' | 'desc'
}

export interface WebsiteListParams extends PaginationParams {
  status?: WebsiteStatus
  search?: string
  is_paused?: boolean
}

export interface MonitoringHistoryParams extends PaginationParams {
  check_type?: CheckType
  status?: WebsiteStatus
  start_date?: string
  end_date?: string
}

export interface NotificationListParams extends PaginationParams {
  is_read?: boolean
  unreadOnly?: boolean
  severity?: NotificationSeverity
  website_id?: string
}

export interface PaginationMeta {
  page: number
  page_size: number
  total: number
  total_pages: number
  has_next: boolean
  has_prev: boolean
}

export interface PaginatedResponse<T> {
  items: T[]
  meta: PaginationMeta
}

export interface ApiResponse<T> {
  data: T
  message?: string
  success: boolean
}

export interface ApiErrorData {
  message?: string
  detail?: string | Array<{ msg: string; loc?: Array<string | number>; type?: string }>
  code?: string
  errors?: Record<string, string[]>
}
