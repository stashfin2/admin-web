// The backend also has PENDING (not submitted yet), which Ops never sees.
export const PROOF_STATUS = {
  INPROGRESS: 'INPROGRESS',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
} as const
export type ProofStatus = (typeof PROOF_STATUS)[keyof typeof PROOF_STATUS]

/** List filter for every status above; never the status of a proof. */
export const ALL_PROOFS = 'ALL'
export type ProofFilter = ProofStatus | typeof ALL_PROOFS

export interface BadgeView {
  label: string
  className: string
}

export const PROOF_STATUS_VIEW: Record<ProofStatus, BadgeView> = {
  INPROGRESS: {
    label: 'Waiting for review',
    className:
      'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  },
  ACCEPTED: {
    label: 'Accepted',
    className:
      'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  },
  REJECTED: {
    label: 'Rejected',
    className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  },
}

export const PROOF_FILTER_LABEL: Record<ProofFilter, string> = {
  [ALL_PROOFS]: 'All',
  INPROGRESS: PROOF_STATUS_VIEW.INPROGRESS.label,
  ACCEPTED: PROOF_STATUS_VIEW.ACCEPTED.label,
  REJECTED: PROOF_STATUS_VIEW.REJECTED.label,
}
export const PROOF_FILTERS: readonly ProofFilter[] = [
  ALL_PROOFS,
  ...Object.values(PROOF_STATUS),
]

/** Set once a proof is accepted. The backend retries PENDING and PROCESSING. */
export const REWARD_STATUS = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  SUCCESS: 'SUCCESS',
  FAILED: 'FAILED',
} as const
export type RewardStatus = (typeof REWARD_STATUS)[keyof typeof REWARD_STATUS]

const REWARD_IN_PROGRESS_VIEW: BadgeView = {
  label: 'Reward processing',
  className: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
}
export const REWARD_STATUS_VIEW: Record<RewardStatus, BadgeView> = {
  PENDING: REWARD_IN_PROGRESS_VIEW,
  PROCESSING: REWARD_IN_PROGRESS_VIEW,
  SUCCESS: {
    label: 'Reward sent',
    className:
      'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  },
  FAILED: { label: 'Reward failed', className: 'bg-red-600 text-white' },
}

export const REWARD_FAILED_MESSAGE =
  "The Stashcoins reward failed and won't be retried. Handle it manually."

/** Added to the message shown after approving. */
export const REWARD_REVIEW_MESSAGE: Record<RewardStatus, string> = {
  PENDING: 'The reward is processing.',
  PROCESSING: 'The reward is processing.',
  SUCCESS: 'The reward was sent.',
  FAILED: 'The reward failed.',
}

export const LEAD_STATUS = {
  INITIATED: 'INITIATED',
  DISBURSED: 'DISBURSED',
} as const
export type LeadStatus = (typeof LEAD_STATUS)[keyof typeof LEAD_STATUS]

export const LEAD_STATUS_LABEL: Record<LeadStatus, string> = {
  INITIATED: 'Initiated',
  DISBURSED: 'Disbursed',
}

export const REVIEW_DECISION = { APPROVE: 'APPROVE', REJECT: 'REJECT' } as const
export type ReviewDecision =
  (typeof REVIEW_DECISION)[keyof typeof REVIEW_DECISION]

export const REVIEW_CODE = {
  PROOF_ACCEPTED: 'PROOF_ACCEPTED',
  PROOF_REJECTED: 'PROOF_REJECTED',
} as const
export type ReviewCode = (typeof REVIEW_CODE)[keyof typeof REVIEW_CODE]

export const REVIEW_MESSAGE: Record<ReviewCode, string> = {
  PROOF_ACCEPTED: 'Proof accepted',
  PROOF_REJECTED: 'Proof rejected',
}

export const PROOF_ERROR = {
  INVALID_REQUEST: 'INVALID_REQUEST',
  PROOF_NOT_FOUND: 'PROOF_NOT_FOUND',
  PROOF_ALREADY_REVIEWED: 'PROOF_ALREADY_REVIEWED',
  STASHCOIN_REWARD_EXISTS: 'STASHCOIN_REWARD_EXISTS',
  REQUEST_IN_PROGRESS: 'REQUEST_IN_PROGRESS',
  LEAD_NOT_ELIGIBLE: 'LEAD_NOT_ELIGIBLE',
  LD_UNAVAILABLE: 'LD_UNAVAILABLE',
  LD_TIMEOUT: 'LD_TIMEOUT',
} as const

// Codes not listed here show the API's own message.
export const PROOF_ERROR_MESSAGE: Record<string, string> = {
  [PROOF_ERROR.REQUEST_IN_PROGRESS]:
    'This proof is being reviewed right now. Try again in a few seconds.',
  [PROOF_ERROR.LEAD_NOT_ELIGIBLE]:
    "This loan can't be used. Select another loan.",
  [PROOF_ERROR.LD_UNAVAILABLE]: 'Service unavailable',
  [PROOF_ERROR.LD_TIMEOUT]: 'The service took too long to respond.',
}

export const NO_ACCESS_MESSAGE = 'No access'
export const NO_REVIEW_ACCESS_MESSAGE =
  "You don't have permission to approve or reject proofs."
export const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.'
export const REVIEW_UNCONFIRMED_MESSAGE =
  "We couldn't confirm whether the review was saved."

export const AMOUNT_NOT_RECEIVED_MESSAGE =
  'Disbursed amount not received yet. Check again later.'
export const LOAN_NOT_DISBURSED_MESSAGE =
  'Loan not marked as disbursed yet. Check again later.'
export const NO_ELIGIBLE_LOAN_MESSAGE =
  'No eligible loan. This proof can only be rejected.'

export const LOAN_NO_LONGER_ELIGIBLE_MESSAGE =
  "This loan can't be used any more. Cancel and select another loan."

export const PROOF_PAGE_SIZE = 20
export const REJECTION_REASON_MAX = 255
// Must stay above the admin backend's own review timeout (25 seconds).
export const REVIEW_TIMEOUT_MS = 30_000
// Must stay above the admin backend's own details timeout (10 seconds).
export const DETAILS_TIMEOUT_MS = 15_000

// File links expire after 5 minutes; ask for new ones a little earlier.
export const FILE_LINK_MAX_AGE_MS = 4 * 60 * 1000

export const PROOF_FILE_TYPE = { JPG: 'jpg', PNG: 'png', PDF: 'pdf' } as const
export type ProofFileType =
  (typeof PROOF_FILE_TYPE)[keyof typeof PROOF_FILE_TYPE]

export const PROOF_QUERY_KEY = {
  LIST: 'lsp-disbursal-proofs',
  DETAILS: 'lsp-disbursal-proof-details',
} as const

export interface ProofApiSuccess<T, C extends string = string> {
  success: true
  code: C
  message: string
  data: T
}

/** 401 and 403 responses carry only `error`. */
export interface ProofApiError {
  error?: string
  code?: string
  message?: string
  field_errors?: Record<string, string[]>
}

export interface ProofListItem {
  proof_id: number
  customer_id: number
  status: ProofStatus
  reward_status: RewardStatus | null
  rejection_reason: string | null
  created_at: string | null
}

export interface ProofPage {
  items: ProofListItem[]
  page: number
  limit: number
  total: number
}

export interface ProofFile {
  file_id: string
  file_type: ProofFileType
  view_url: string
}

export interface ProofLead {
  lead_id: number
  lender_name: string
  lead_status: LeadStatus
  disbursed_amount: number | null
  lead_created_at: string | null
}

export interface ProofDetails {
  proof: ProofListItem
  customer_name: string | null
  files: ProofFile[]
  leads: ProofLead[]
}

export type ReviewBody =
  | { decision: typeof REVIEW_DECISION.APPROVE; lead_id: number }
  | { decision: typeof REVIEW_DECISION.REJECT; rejection_reason: string }

export interface ReviewResult {
  proof_status: ProofStatus
  reward_status: RewardStatus | null
}
