import { isAxiosError } from 'axios'
import {
  AMOUNT_NOT_RECEIVED_MESSAGE,
  GENERIC_ERROR_MESSAGE,
  LEAD_STATUS,
  LOAN_NOT_DISBURSED_MESSAGE,
  NO_ACCESS_MESSAGE,
  NO_ELIGIBLE_LOAN_MESSAGE,
  PROOF_ERROR_MESSAGE,
  REVIEW_MESSAGE,
  REWARD_REVIEW_MESSAGE,
  type ProofApiError,
  type ProofApiSuccess,
  type ProofLead,
  type ReviewCode,
  type ReviewResult,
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

export function getReviewMessage({
  code,
  data,
}: ProofApiSuccess<ReviewResult, ReviewCode>) {
  const message = REVIEW_MESSAGE[code]
  return data.reward_status
    ? `${message}. ${REWARD_REVIEW_MESSAGE[data.reward_status]}`
    : message
}

export function isEligibleLead(lead: ProofLead) {
  return (
    lead.lead_status === LEAD_STATUS.DISBURSED && lead.disbursed_amount !== null
  )
}

/** Why none of these loans can be selected: some may become eligible later. */
export function getNoEligibleLoanMessage(leads: ProofLead[]) {
  if (leads.some((lead) => lead.lead_status === LEAD_STATUS.DISBURSED)) {
    return AMOUNT_NOT_RECEIVED_MESSAGE
  }
  if (leads.some((lead) => lead.lead_status === LEAD_STATUS.INITIATED)) {
    return LOAN_NOT_DISBURSED_MESSAGE
  }
  return NO_ELIGIBLE_LOAN_MESSAGE
}

export function formatAmount(amount: number | null) {
  return amount === null ? '—' : `₹${amount.toLocaleString('en-IN')}`
}
