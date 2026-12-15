export interface LenderPauseConfig {
  is_paused: boolean
  paused_at: string | null
  resumed_at: string | null
  grace_ends_at: string | null
  threshold: number
  grace_period_days: number
}

export interface LenderRateLimitConfig {
  controls_enabled: boolean
  pause: LenderPauseConfig
}

export interface LenderLimits {
  daily: number
  weekly: number
  monthly: number
  enabled: boolean
}

export interface LenderMetadata {
  logo: string
  title: string
  limits: LenderLimits
  tenure: string
  interest_rate: string
  tnc_link?: string
  privacy_policy_link?: string
  basic_details?: { order: number; subtitle: string }
  choice?: { subtitle: string }
}

export interface Lender {
  lender_id: number
  lender_name: string
  is_active: boolean
  loan_type: string
  rate_limit_config: LenderRateLimitConfig | null
  metadata: LenderMetadata
}

export interface EditFormState {
  is_active: boolean
  controls_enabled: boolean
  threshold: number
  grace_period_days: number
  daily: number
  weekly: number
  monthly: number
  limits_enabled: boolean
  title: string
  interest_rate: string
}
