import { cn } from '@/lib/utils'
import { PROOF_STATUS_VIEW, type ProofStatus } from '../schema/disbursal-proof'

export function ProofStatusBadge({ status }: { status: ProofStatus }) {
  const { label, className } = PROOF_STATUS_VIEW[status]
  return (
    <span
      className={cn(
        'rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap',
        className
      )}
    >
      {label}
    </span>
  )
}
