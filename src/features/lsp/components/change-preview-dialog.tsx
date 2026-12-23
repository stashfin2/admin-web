import { ArrowLeft, Info } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { isLenderInGrace } from '../lender-state'
import type { Lender, EditFormState } from '../types'

const FIELD_LABELS: Record<keyof EditFormState, string> = {
  is_active: 'Lender Active',
  controls_enabled: 'Auto-Pause Controls',
  threshold: 'Threshold',
  grace_period_days: 'Grace Period',
  daily: 'Daily Limit',
  weekly: 'Weekly Limit',
  monthly: 'Monthly Limit',
  limits_enabled: 'Limits Enforced',
  title: 'Display Name',
  interest_rate: 'Interest Rate',
}

function formatValue(key: keyof EditFormState, value: EditFormState[keyof EditFormState]): string {
  if (typeof value === 'boolean') return value ? 'On' : 'Off'
  if (key === 'threshold' && typeof value === 'number')
    return `${value} (${(value * 100).toFixed(0)}%)`
  if (key === 'grace_period_days') return `${value} days`
  if (typeof value === 'number') return value.toLocaleString('en-IN')
  return String(value)
}

export function ChangePreviewDialog({
  open,
  onOpenChange,
  lender,
  original,
  updated,
  saving,
  onConfirm,
  onBack,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  lender: Lender
  original: EditFormState
  updated: EditFormState
  saving: boolean
  onConfirm: () => void
  onBack: () => void
}) {
  const allKeys = (Object.keys(original) as (keyof EditFormState)[]).filter(
    (k) => k !== 'grace_period_days' || isLenderInGrace(lender)
  )
  const changed = allKeys.filter((k) => original[k] !== updated[k])
  const unchanged = allKeys.filter((k) => original[k] === updated[k])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-[560px] max-h-[90vh] overflow-y-auto'>
        <DialogHeader>
          <DialogTitle>Review Changes</DialogTitle>
          <DialogDescription>
            {lender.metadata?.title || lender.lender_name} · ID:{' '}
            {lender.lender_id} — confirm before saving
          </DialogDescription>
        </DialogHeader>

        <div className='flex flex-col gap-0'>
          {/* Table header */}
          <div className='grid grid-cols-[140px_1fr_1fr] border-b-2 pb-2 mb-1'>
            <span className='text-[11px] font-semibold text-muted-foreground uppercase tracking-wider'>
              Field
            </span>
            <span className='text-[11px] font-semibold text-muted-foreground uppercase tracking-wider'>
              Previous
            </span>
            <span className='text-[11px] font-semibold text-muted-foreground uppercase tracking-wider'>
              New
            </span>
          </div>

          {/* Changed rows */}
          {changed.map((key) => (
            <div
              key={key}
              className='grid grid-cols-[140px_1fr_1fr] py-2.5 border-b bg-amber-50/50 dark:bg-amber-900/10'
            >
              <span className='text-sm font-medium'>{FIELD_LABELS[key]}</span>
              <span className='text-sm text-muted-foreground line-through tabular-nums'>
                {formatValue(key, original[key])}
              </span>
              <div className='flex items-center gap-1.5'>
                <span className='text-sm font-semibold tabular-nums'>
                  {formatValue(key, updated[key])}
                </span>
                <div className='w-1.5 h-1.5 rounded-full bg-amber-500' />
              </div>
            </div>
          ))}

          {/* Unchanged rows */}
          {unchanged.map((key) => (
            <div
              key={key}
              className='grid grid-cols-[140px_1fr_1fr] py-2.5 border-b opacity-50'
            >
              <span className='text-sm text-muted-foreground'>
                {FIELD_LABELS[key]}
              </span>
              <span className='text-sm text-muted-foreground tabular-nums'>
                {formatValue(key, original[key])}
              </span>
              <span className='text-sm text-muted-foreground tabular-nums'>
                {formatValue(key, updated[key])}
              </span>
            </div>
          ))}

          {/* Summary */}
          <div className='mt-3 flex items-center gap-2 rounded-lg bg-blue-50 border border-blue-200 px-3 py-2.5 dark:bg-blue-900/20 dark:border-blue-800'>
            <Info className='w-4 h-4 text-blue-600 shrink-0' />
            <span className='text-xs font-medium text-blue-700 dark:text-blue-300'>
              {changed.length} field{changed.length !== 1 && 's'} changed
            </span>
          </div>
        </div>

        <DialogFooter className='flex-row justify-between sm:justify-between'>
          <Button variant='ghost' size='sm' onClick={onBack} className='gap-1'>
            <ArrowLeft className='w-3.5 h-3.5' />
            Back to Edit
          </Button>
          <div className='flex gap-2'>
            <Button variant='outline' onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              className='bg-green-600 hover:bg-green-700 text-white'
              disabled={saving}
              onClick={onConfirm}
            >
              {saving ? 'Saving...' : 'Confirm & Save'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
