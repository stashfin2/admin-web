import { cn } from '@/lib/utils'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { formatAmount, isEligibleLead } from '../helpers/disbursal-proof'
import { LEAD_STATUS_LABEL, type ProofLead } from '../schema/disbursal-proof'

export function ProofLeadPicker({
  leads,
  selectedId,
  readOnly,
  onSelect,
}: {
  leads: ProofLead[]
  selectedId: number | null
  readOnly: boolean
  onSelect: (leadId: number) => void
}) {
  return (
    <RadioGroup
      aria-label="Customer's loans"
      value={selectedId === null ? '' : String(selectedId)}
      onValueChange={(value) => onSelect(Number(value))}
    >
      {leads.map((lead) => {
        const id = `lead-${lead.lead_id}`
        const disabled = readOnly || !isEligibleLead(lead)
        return (
          <Label
            key={lead.lead_id}
            htmlFor={id}
            className={cn(
              'flex items-center gap-3 rounded-lg border p-3 font-normal',
              disabled ? 'bg-muted/50' : 'cursor-pointer',
              lead.lead_id === selectedId && 'border-primary'
            )}
          >
            {!readOnly && (
              <RadioGroupItem
                id={id}
                value={String(lead.lead_id)}
                disabled={disabled}
              />
            )}
            <span className='min-w-0 flex-1'>
              <span className='block font-semibold capitalize'>
                {lead.lender_name}
              </span>
              <span className='text-muted-foreground mt-1 block text-xs tabular-nums'>
                {LEAD_STATUS_LABEL[lead.lead_status]} ·{' '}
                {lead.lead_created_at ?? '—'}
              </span>
            </span>
            <span className='font-semibold tabular-nums'>
              {formatAmount(lead.disbursed_amount)}
            </span>
          </Label>
        )
      })}
    </RadioGroup>
  )
}
