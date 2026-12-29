import { isAxiosError } from 'axios'
import {
  GENERIC_ERROR_MESSAGE,
  LEAD_STATUS,
  NO_ACCESS_MESSAGE,
  PROOF_ERROR_MESSAGE,
  type ProofApiError,
  type ProofLead,
} from '../schema/disbursal-proof'

export function getProofError(err: unknown) {
  const response = isAxiosError<ProofApiError>(err) ? err.response : undefined
  const body = response?.data
  const code = body?.code
  const message =
    response?.status === 403
      ? NO_ACCESS_MESSAGE
      : (code && PROOF_ERROR_MESSAGE[code]) ||
        body?.message ||
        body?.error ||
        GENERIC_ERROR_MESSAGE
  return {
    status: response?.status,
    code,
    message,
    fieldErrors: Object.values(body?.field_errors ?? {}).flat(),
  }
}

export function isEligibleLead(lead: ProofLead) {
  return (
    lead.lead_status === LEAD_STATUS.DISBURSED && lead.disbursed_amount !== null
  )
}

export function formatAmount(amount: number | null) {
  return amount === null ? '—' : `₹${amount.toLocaleString('en-IN')}`
}
