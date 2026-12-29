import { useState } from 'react'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { formatAmount } from '../helpers/disbursal-proof'
import {
  LOAN_NO_LONGER_ELIGIBLE_MESSAGE,
  REJECTION_REASON_MAX,
  REVIEW_DECISION,
  REVIEW_TIMEOUT_MS,
  type ProofLead,
  type ReviewBody,
  type ReviewDecision,
} from '../schema/disbursal-proof'

export function ProofReviewDialog({
  proofId,
  decision,
  lead,
  pending,
  errors,
  onCancel,
  onSubmit,
}: {
  proofId: number
  decision: ReviewDecision
  lead?: ProofLead
  pending: boolean
  errors: string[]
  onCancel: () => void
  onSubmit: (body: ReviewBody) => void
}) {
  const [reason, setReason] = useState('')
  const isReject = decision === REVIEW_DECISION.REJECT
  // The loans can refresh while this dialog is open.
  const loanMissing = !isReject && !lead && !pending

  return (
    <AlertDialog open onOpenChange={(open) => !open && !pending && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {isReject ? `Reject proof ${proofId}` : `Approve proof ${proofId}?`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isReject
              ? 'Give a reason for rejecting this proof.'
              : 'The customer will be rewarded with Stashcoins.'}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {!isReject && lead && (
          <div className='bg-muted flex items-center justify-between gap-3 rounded-lg p-3 text-sm'>
            <span className='capitalize'>{lead.lender_name}</span>
            <span className='text-base font-semibold tabular-nums'>
              {formatAmount(lead.disbursed_amount)}
            </span>
          </div>
        )}
        {isReject && (
          <div className='flex flex-col gap-2'>
            <Label htmlFor='rejection-reason'>Reason (required)</Label>
            <Textarea
              id='rejection-reason'
              value={reason}
              maxLength={REJECTION_REASON_MAX}
              disabled={pending}
              onChange={(e) => setReason(e.target.value)}
            />
            <span className='text-muted-foreground text-right text-xs'>
              {reason.length}/{REJECTION_REASON_MAX}
            </span>
          </div>
        )}
        {loanMissing && (
          <p role='alert' className='text-sm text-red-500'>
            {LOAN_NO_LONGER_ELIGIBLE_MESSAGE}
          </p>
        )}
        {errors.map((error) => (
          <p key={error} role='alert' className='text-sm text-red-500'>
            {error}
          </p>
        ))}

        <AlertDialogFooter className='items-center'>
          {pending && (
            <span
              role='status'
              className='text-muted-foreground mr-auto text-xs'
            >
              This can take up to {REVIEW_TIMEOUT_MS / 1000} seconds
            </span>
          )}
          <Button variant='outline' disabled={pending} onClick={onCancel}>
            Cancel
          </Button>
          <Button
            variant={isReject ? 'destructive' : 'default'}
            disabled={pending || loanMissing || (isReject && !reason.trim())}
            onClick={() => {
              if (isReject) {
                onSubmit({
                  decision: REVIEW_DECISION.REJECT,
                  rejection_reason: reason.trim(),
                })
              } else if (lead) {
                onSubmit({
                  decision: REVIEW_DECISION.APPROVE,
                  lead_id: lead.lead_id,
                })
              }
            }}
          >
            {pending
              ? 'Sending...'
              : isReject
                ? 'Reject proof'
                : 'Approve proof'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
