import axios from 'axios'
import {
  DETAILS_TIMEOUT_MS,
  REVIEW_TIMEOUT_MS,
  type ProofApiSuccess,
  type ProofDetails,
  type ProofPage,
  type ProofStatus,
  type ReviewBody,
  type ReviewCode,
  type ReviewResult,
} from './schema/disbursal-proof'
import type { Lender } from './types'

const BACKEND_BASE_URL = import.meta.env.VITE_BACKEND_BASE_URL

const getToken = () => {
  const match = document.cookie.match(/(?:^|; )auth_token=([^;]*)/)
  return match ? decodeURIComponent(match[1]) : ''
}

const client = () =>
  axios.create({
    baseURL: `${BACKEND_BASE_URL}/v1/lre`,
    headers: { Authorization: `Bearer ${getToken()}` },
  })

export async function fetchLenders(): Promise<Lender[]> {
  const { data } = await client().get('/lenders/status')
  return data.data ?? []
}

export async function toggleActive(id: number, is_active: boolean) {
  const { data } = await client().post(`/lender/${id}/toggle-active`, {
    is_active,
  })
  return data
}

export async function updateControls(id: number, controls_enabled: boolean) {
  const { data } = await client().post(`/lender/${id}/controls`, {
    controls_enabled,
  })
  return data
}

export async function updateThreshold(id: number, threshold: number) {
  const { data } = await client().post(`/lender/${id}/threshold`, {
    threshold,
  })
  return data
}

export async function updateLimits(
  id: number,
  limits: { daily: number; weekly: number; monthly: number; enabled: boolean }
) {
  const { data } = await client().post(`/lender/${id}/limits`, limits)
  return data
}

export async function updateDetails(
  id: number,
  details: { title?: string; interest_rate?: string }
) {
  const { data } = await client().post(`/lender/${id}/details`, details)
  return data
}

export async function resumeLender(id: number, grace_period_days?: number) {
  const { data } = await client().post(`/lender/${id}/resume`, {
    ...(grace_period_days !== undefined && { grace_period_days }),
  })
  return data
}

export async function fetchProofs(params: {
  status: ProofStatus
  page: number
  limit: number
}) {
  const { data } = await client().get<ProofApiSuccess<ProofPage>>(
    '/disbursal-proofs',
    { params }
  )
  return data.data
}

export async function fetchProofDetails(proofId: number) {
  const { data } = await client().get<ProofApiSuccess<ProofDetails>>(
    `/disbursal-proofs/${proofId}/details`,
    { timeout: DETAILS_TIMEOUT_MS }
  )
  return data.data
}

export async function reviewProof(proofId: number, body: ReviewBody) {
  const { data } = await client().post<
    ProofApiSuccess<ReviewResult, ReviewCode>
  >(`/disbursal-proofs/${proofId}/review`, body, { timeout: REVIEW_TIMEOUT_MS })
  return data
}
