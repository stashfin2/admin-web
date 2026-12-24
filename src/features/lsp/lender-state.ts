import type { Lender } from './types'

export function isLenderInGrace(lender: Lender): boolean {
  const pause = lender.rate_limit_config?.pause
  if (!pause || pause.is_paused || !pause.grace_ends_at) return false
  return new Date(pause.grace_ends_at).getTime() > Date.now()
}
