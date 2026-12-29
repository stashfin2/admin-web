import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { fetchProofDetails, reviewProof } from '../api'
import {
  getNoEligibleLoanMessage,
  getProofError,
  getReviewMessage,
  isEligibleLead,
} from '../helpers/disbursal-proof'
import {
  NO_REVIEW_ACCESS_MESSAGE,
  PROOF_ERROR,
  PROOF_QUERY_KEY,
  PROOF_STATUS,
  REVIEW_DECISION,
  REVIEW_UNCONFIRMED_MESSAGE,
  REWARD_FAILED_MESSAGE,
  REWARD_STATUS,
  type ProofListItem,
  type ReviewBody,
  type ReviewDecision,
  type ReviewResult,
} from '../schema/disbursal-proof'
import { ProofFilePreview } from './proof-file-preview'
import { ProofLeadPicker } from './proof-lead-picker'
import { ProofReviewDialog } from './proof-review-dialog'
import { ProofStatusBadge, RewardStatusBadge } from './proof-status-badge'

export function ProofReviewSheet({
  proof,
  onClose,
}: {
  proof: ProofListItem
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [decision, setDecision] = useState<ReviewDecision | null>(null)
  const [reviewed, setReviewed] = useState<ReviewResult | null>(null)
  // Set when this proof must not be reviewed again from this panel.
  const [locked, setLocked] = useState(false)
  const [approveBlocked, setApproveBlocked] = useState(false)
  const [leadId, setLeadId] = useState<number | null>(null)
  const [notice, setNotice] = useState('')
  const [fieldErrors, setFieldErrors] = useState<string[]>([])

  const details = useQuery({
    queryKey: [PROOF_QUERY_KEY.DETAILS, proof.proof_id],
    queryFn: () => fetchProofDetails(proof.proof_id),
    retry: false,
    // The file links in this response expire, so don't keep it once closed.
    gcTime: 0,
    // Fail when offline instead of waiting for the network.
    networkMode: 'always',
    meta: { skipErrorPage: true },
  })
  const detailsError = details.isError ? getProofError(details.error) : null

  const latest = details.data?.proof ?? proof
  // Use the review's own answer until the details reload with it.
  const { proof_status: status, reward_status: rewardStatus } =
    reviewed && latest.status === PROOF_STATUS.INPROGRESS
      ? reviewed
      : { proof_status: latest.status, reward_status: latest.reward_status }

  const canReview = status === PROOF_STATUS.INPROGRESS && !locked
  const eligibleLeads = details.data?.leads.filter(isEligibleLead) ?? []
  const selectedLead = eligibleLeads.find((lead) => lead.lead_id === leadId)

  const refreshFiles = async () => {
    const { data, isSuccess } = await details.refetch()
    return isSuccess ? data.files : null
  }

  const checkReviewSaved = async (errorMessage: string) => {
    const { data, isSuccess } = await details.refetch()
    if (!isSuccess) {
      setNotice(
        `${REVIEW_UNCONFIRMED_MESSAGE} Close this and check the list before trying again.`
      )
    } else if (data.proof.status === PROOF_STATUS.INPROGRESS) {
      setLocked(false)
      setNotice(
        `${errorMessage.replace(/\.$/, '')}. The proof is still waiting for review.`
      )
    } else {
      setNotice('The review was saved. The latest status is shown above.')
    }
  }

  const refreshList = () =>
    queryClient.invalidateQueries({ queryKey: [PROOF_QUERY_KEY.LIST] })

  const review = useMutation({
    mutationFn: (body: ReviewBody) => reviewProof(proof.proof_id, body),
    retry: false,
    // Never hold a review while offline and send it later.
    networkMode: 'always',
    onSuccess: (response) => {
      setReviewed(response.data)
      setNotice(getReviewMessage(response))
      setDecision(null)
      refreshList()
      queryClient.invalidateQueries({
        queryKey: [PROOF_QUERY_KEY.DETAILS, proof.proof_id],
      })
    },
    onError: (err) => {
      const {
        status: httpStatus,
        code,
        message,
        fieldErrors,
      } = getProofError(err)

      if (httpStatus === 401) {
        navigate({
          to: '/sign-in',
          search: { redirect: window.location.pathname },
        })
        return
      }
      if (httpStatus === 403) {
        setLocked(true)
        setDecision(null)
        setNotice(NO_REVIEW_ACCESS_MESSAGE)
        return
      }
      if (code === PROOF_ERROR.INVALID_REQUEST) {
        setFieldErrors(fieldErrors.length ? fieldErrors : [message])
        return
      }

      // No response or a 5xx: the review may still have been saved, so allow
      // another try only once the backend says the proof is still waiting.
      if (!httpStatus || httpStatus >= 500) {
        setLocked(true)
        setDecision(null)
        setNotice(`${REVIEW_UNCONFIRMED_MESSAGE} Checking its status...`)
        refreshList()
        // Not awaited: the panel can't be closed until this handler ends.
        void checkReviewSaved(message)
        return
      }

      if (code === PROOF_ERROR.PROOF_NOT_FOUND) {
        toast.error(message)
        refreshList()
        onClose()
        return
      }

      setDecision(null)
      setNotice(message)
      if (code === PROOF_ERROR.STASHCOIN_REWARD_EXISTS) setApproveBlocked(true)
      if (code === PROOF_ERROR.LEAD_NOT_ELIGIBLE) {
        setLeadId(null)
        details.refetch()
      }
      if (code === PROOF_ERROR.PROOF_ALREADY_REVIEWED) {
        setLocked(true)
        refreshList()
        details.refetch()
      }
    },
  })

  const openDialog = (next: ReviewDecision) => {
    setNotice('')
    setFieldErrors([])
    setDecision(next)
  }

  return (
    <Sheet
      open
      onOpenChange={(open) => !open && !review.isPending && onClose()}
    >
      <SheetContent className='w-full gap-0 sm:max-w-4xl'>
        <SheetHeader className='border-b pr-12'>
          <SheetTitle className='flex flex-wrap items-center gap-2'>
            Proof {proof.proof_id}
            <ProofStatusBadge status={status} />
            {rewardStatus && <RewardStatusBadge status={rewardStatus} />}
          </SheetTitle>
          <SheetDescription>
            {details.data?.customer_name && `${details.data.customer_name} · `}
            Customer {proof.customer_id} · Uploaded {proof.created_at ?? '—'}
          </SheetDescription>
        </SheetHeader>

        <div className='flex-1 overflow-y-auto p-4'>
          {rewardStatus === REWARD_STATUS.FAILED && (
            <p
              role='alert'
              className='mb-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm font-medium text-red-800 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300'
            >
              {REWARD_FAILED_MESSAGE}
            </p>
          )}
          {latest.rejection_reason && (
            <p className='bg-muted mb-4 rounded-lg p-3 text-sm break-words'>
              <span className='font-semibold'>Rejection reason:</span>{' '}
              {latest.rejection_reason}
            </p>
          )}
          {details.data ? (
            <div className='grid gap-6 md:grid-cols-2'>
              <section className='min-w-0'>
                <h3 className='mb-2 text-sm font-semibold'>Uploaded files</h3>
                <ProofFilePreview
                  files={details.data.files}
                  fetchedAt={details.dataUpdatedAt}
                  onRefresh={refreshFiles}
                />
              </section>

              <section className='min-w-0'>
                <h3 className='text-sm font-semibold'>
                  {canReview ? 'Select the matching loan' : "Customer's loans"}
                </h3>
                {canReview && (
                  <p className='text-muted-foreground text-xs'>
                    Only a disbursed loan with an amount can be selected.
                  </p>
                )}
                <div className='mt-3 flex flex-col gap-3'>
                  <ProofLeadPicker
                    leads={details.data.leads}
                    selectedId={selectedLead?.lead_id ?? null}
                    readOnly={!canReview}
                    onSelect={setLeadId}
                  />
                  {canReview && !eligibleLeads.length ? (
                    <p className='rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-900/20 dark:text-amber-300'>
                      {getNoEligibleLoanMessage(details.data.leads)}
                    </p>
                  ) : (
                    !details.data.leads.length && (
                      <p className='text-muted-foreground text-sm'>
                        No loans found
                      </p>
                    )
                  )}
                </div>
              </section>
            </div>
          ) : detailsError && !details.isFetching ? (
            <div className='flex flex-col items-start gap-3 text-sm'>
              <span className='text-red-500'>{detailsError.message}</span>
              {detailsError.code !== PROOF_ERROR.PROOF_NOT_FOUND && (
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => details.refetch()}
                >
                  Try again
                </Button>
              )}
            </div>
          ) : (
            <span className='text-muted-foreground text-sm'>
              Loading details...
            </span>
          )}
        </div>

        <SheetFooter className='flex-row flex-wrap items-center justify-end border-t'>
          <p role='status' className='mr-auto text-sm font-medium'>
            {notice}
          </p>
          {canReview && details.data && (
            <>
              <Button
                variant='outline'
                className='text-red-600'
                disabled={review.isPending}
                onClick={() => openDialog(REVIEW_DECISION.REJECT)}
              >
                Reject
              </Button>
              <Button
                disabled={review.isPending || !selectedLead || approveBlocked}
                onClick={() => openDialog(REVIEW_DECISION.APPROVE)}
              >
                Approve
              </Button>
            </>
          )}
        </SheetFooter>

        {decision && (
          <ProofReviewDialog
            proofId={proof.proof_id}
            decision={decision}
            lead={selectedLead}
            pending={review.isPending}
            errors={fieldErrors}
            onCancel={() => setDecision(null)}
            onSubmit={(body) => {
              setFieldErrors([])
              review.mutate(body)
            }}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}
