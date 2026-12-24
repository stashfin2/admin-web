import { AlertTriangle, Pencil } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { Lender } from '../types'

function formatNumber(n: number) {
  return n.toLocaleString('en-IN')
}

function getGraceStatus(lender: Lender) {
  const pause = lender.rate_limit_config?.pause
  if (!pause?.grace_ends_at) return { label: '—', variant: 'muted' as const }
  const ends = new Date(pause.grace_ends_at)
  const now = new Date()
  const daysLeft = Math.ceil((ends.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  if (daysLeft > 0) return { label: `${daysLeft}d left`, variant: 'active' as const }
  return { label: 'Expired', variant: 'expired' as const }
}

export function LenderCard({
  lender,
  onEdit,
}: {
  lender: Lender
  onEdit: (lender: Lender) => void
}) {
  const config = lender.rate_limit_config
  const pause = config?.pause
  const isPaused = pause?.is_paused ?? false
  const isInactive = !lender.is_active
  const grace = getGraceStatus(lender)
  const limits = lender.metadata?.limits

  return (
    <div
      className={`rounded-xl border p-5 flex flex-col gap-3.5 bg-card ${
        isPaused ? 'border-amber-400 border-2' : ''
      } ${isInactive ? 'opacity-55' : ''}`}
    >
      {/* Header row */}
      <div className='flex items-center gap-3'>
        <Avatar className='size-10 rounded-lg bg-white border'>
          {lender.metadata?.logo && (
            <AvatarImage
              src={lender.metadata.logo}
              alt={lender.metadata?.title || lender.lender_name}
              className='object-contain p-1'
            />
          )}
          <AvatarFallback
            className={`rounded-lg text-xs font-bold ${
              isInactive
                ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400'
                : isPaused
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                  : 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
            }`}
          >
            {lender.lender_name.slice(0, 3).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className='flex-1 min-w-0'>
          <div className='text-sm font-semibold truncate'>
            {lender.metadata?.title || lender.lender_name}
          </div>
          <div className='text-xs text-muted-foreground'>
            ID: {lender.lender_id} · {lender.loan_type}
            {lender.metadata?.interest_rate && ` · ${lender.metadata.interest_rate}`}
          </div>
        </div>
        {isInactive ? (
          <Badge variant='destructive' className='text-[11px]'>
            Inactive
          </Badge>
        ) : isPaused ? (
          <span className='px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[11px] font-semibold dark:bg-amber-900/30 dark:text-amber-400'>
            Paused
          </span>
        ) : (
          <span className='px-2.5 py-0.5 rounded-full bg-green-100 text-green-700 text-[11px] font-semibold dark:bg-green-900/30 dark:text-green-400'>
            Active
          </span>
        )}
      </div>

      {/* Pause alert */}
      {isPaused && pause?.paused_at && (
        <div className='flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 dark:bg-amber-900/20 dark:border-amber-800'>
          <AlertTriangle className='w-4 h-4 text-amber-600 shrink-0' />
          <span className='text-xs font-medium text-amber-800 dark:text-amber-300'>
            Auto-paused since{' '}
            {new Date(pause.paused_at).toLocaleDateString('en-IN', {
              month: 'short',
              day: 'numeric',
            })}{' '}
            — click Edit to resume
          </span>
        </div>
      )}

      {/* Metrics row */}
      <div className='grid grid-cols-5 gap-1.5'>
        <MetricCell
          label='Threshold'
          value={
            config ? `${((pause?.threshold ?? 0) * 100).toFixed(0)}%` : '—'
          }
          muted={isInactive}
        />
        <MetricCell
          label='Daily'
          value={limits?.daily ? formatNumber(limits.daily) : '—'}
          muted={isInactive || !limits?.enabled}
        />
        <MetricCell
          label='Weekly'
          value={limits?.weekly ? formatNumber(limits.weekly) : '—'}
          muted={isInactive || !limits?.enabled}
        />
        <MetricCell
          label='Monthly'
          value={limits?.monthly ? formatNumber(limits.monthly) : '—'}
          muted={isInactive || !limits?.enabled}
        />
        <div
          className={`text-center py-2 px-0.5 rounded-md ${
            grace.variant === 'active'
              ? 'bg-green-50 border border-green-200 dark:bg-green-900/20 dark:border-green-800'
              : grace.variant === 'expired'
                ? 'bg-red-50 border border-red-200 dark:bg-red-900/20 dark:border-red-800'
                : 'bg-muted/50'
          }`}
        >
          <div
            className={`text-[10px] mb-0.5 ${
              grace.variant === 'active'
                ? 'text-green-600 dark:text-green-400'
                : grace.variant === 'expired'
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-muted-foreground'
            }`}
          >
            Grace
          </div>
          <div
            className={`text-xs font-semibold tabular-nums ${
              grace.variant === 'active'
                ? 'text-green-600 dark:text-green-400'
                : grace.variant === 'expired'
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-muted-foreground'
            }`}
          >
            {grace.label}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className='flex items-center justify-between'>
        <div className='flex gap-1.5'>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
              config?.controls_enabled
                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                : 'bg-muted text-muted-foreground'
            }`}
          >
            Controls {config?.controls_enabled ? 'On' : 'Off'}
          </span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
              limits?.enabled
                ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                : 'bg-muted text-muted-foreground'
            }`}
          >
            Limits {limits?.enabled ? 'On' : 'Off'}
          </span>
        </div>
        <Button
          variant='outline'
          size='sm'
          className='h-7 text-xs gap-1'
          onClick={() => onEdit(lender)}
        >
          <Pencil className='w-3 h-3' />
          Edit
        </Button>
      </div>
    </div>
  )
}

function MetricCell({
  label,
  value,
  muted,
}: {
  label: string
  value: string
  muted?: boolean
}) {
  return (
    <div className='text-center py-2 px-0.5 bg-muted/50 rounded-md'>
      <div className='text-[10px] text-muted-foreground mb-0.5'>{label}</div>
      <div
        className={`text-xs font-semibold tabular-nums ${muted ? 'text-muted-foreground' : ''}`}
      >
        {value}
      </div>
    </div>
  )
}
