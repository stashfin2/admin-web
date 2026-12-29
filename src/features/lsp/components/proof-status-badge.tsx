import { cn } from '@/lib/utils'
import {
  PROOF_STATUS_VIEW,
  REWARD_STATUS_VIEW,
  type BadgeView,
  type ProofStatus,
  type RewardStatus,
} from '../schema/disbursal-proof'

export function ProofStatusBadge({ status }: { status: ProofStatus }) {
  return <Badge view={PROOF_STATUS_VIEW[status]} />
}

export function RewardStatusBadge({ status }: { status: RewardStatus }) {
  return <Badge view={REWARD_STATUS_VIEW[status]} />
}

function Badge({ view }: { view: BadgeView }) {
  return (
    <span
      className={cn(
        'rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap',
        view.className
      )}
    >
      {view.label}
    </span>
  )
}
