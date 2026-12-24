import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import type { Lender, EditFormState } from '../types'
import { resumeLender } from '../api'
import { isLenderInGrace } from '../lender-state'
import { ChangePreviewDialog } from './change-preview-dialog'

export function getInitialFormState(lender: Lender): EditFormState {
  const config = lender.rate_limit_config
  const pause = config?.pause
  const limits = lender.metadata?.limits
  return {
    is_active: lender.is_active,
    controls_enabled: config?.controls_enabled ?? false,
    threshold: pause?.threshold ?? 0.05,
    grace_period_days: pause?.grace_period_days ?? 0,
    daily: limits?.daily ?? 0,
    weekly: limits?.weekly ?? 0,
    monthly: limits?.monthly ?? 0,
    limits_enabled: limits?.enabled ?? false,
    title: lender.metadata?.title ?? lender.lender_name,
    interest_rate: lender.metadata?.interest_rate ?? '',
  }
}

export function EditLenderModal({
  lender,
  open,
  onOpenChange,
  onSave,
  onResumed,
  saving,
}: {
  lender: Lender
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (lender: Lender, original: EditFormState, updated: EditFormState) => void
  onResumed: () => void
  saving: boolean
}) {
  const original = getInitialFormState(lender)
  const [form, setForm] = useState<EditFormState>(original)
  const [resumeGraceDays, setResumeGraceDays] = useState(7)
  const [showPreview, setShowPreview] = useState(false)
  const [resuming, setResuming] = useState(false)

  const handleResume = async () => {
    setResuming(true)
    try {
      await resumeLender(lender.lender_id, resumeGraceDays)
      onResumed()
      onOpenChange(false)
    } catch {
      setResuming(false)
    }
  }

  const isPaused = lender.rate_limit_config?.pause?.is_paused ?? false
  const pausedAt = lender.rate_limit_config?.pause?.paused_at
  const inGrace = isLenderInGrace(lender)
  const graceEndsAt = lender.rate_limit_config?.pause?.grace_ends_at

  const set = <K extends keyof EditFormState>(key: K, value: EditFormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const hasChanges = (Object.keys(original) as (keyof EditFormState)[]).some(
    (k) => original[k] !== form[k]
  )

  return (
    <>
      <Dialog open={open && !showPreview} onOpenChange={onOpenChange}>
        <DialogContent className='sm:max-w-[560px] max-h-[90vh] overflow-y-auto'>
          <DialogHeader>
            <DialogTitle>Edit Lender</DialogTitle>
            <DialogDescription>
              {lender.metadata?.title || lender.lender_name} · ID:{' '}
              {lender.lender_id} · {lender.loan_type}
            </DialogDescription>
          </DialogHeader>

          <div className='flex flex-col gap-6'>
            {/* Resume section — only for paused lenders */}
            {isPaused && (
              <div className='rounded-lg border border-amber-200 bg-amber-50 p-4 flex flex-col gap-3 dark:bg-amber-900/20 dark:border-amber-800'>
                <div className='flex items-center gap-2'>
                  <AlertTriangle className='w-4 h-4 text-amber-600' />
                  <span className='text-sm font-semibold text-amber-800 dark:text-amber-300'>
                    Auto-paused
                    {pausedAt &&
                      ` since ${new Date(pausedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}`}
                  </span>
                </div>
                <p className='text-xs text-amber-800/80 dark:text-amber-300/80'>
                  This lender was paused because disbursal ratio fell below the
                  threshold. Resume to start receiving leads again.
                </p>
                <div className='flex items-center gap-3'>
                  <Label className='text-xs text-amber-800 dark:text-amber-300 whitespace-nowrap'>
                    Grace period after resume:
                  </Label>
                  <Input
                    type='number'
                    min={0}
                    className='w-16 h-8 text-sm'
                    value={resumeGraceDays}
                    onChange={(e) =>
                      setResumeGraceDays(Number(e.target.value) || 0)
                    }
                  />
                  <span className='text-xs text-amber-800 dark:text-amber-300'>
                    days
                  </span>
                  <div className='flex-1' />
                  <Button
                    size='sm'
                    className='bg-amber-600 hover:bg-amber-700 text-white'
                    disabled={resuming}
                    onClick={handleResume}
                  >
                    {resuming ? 'Resuming...' : 'Resume Lender'}
                  </Button>
                </div>
              </div>
            )}

            {/* Status toggles */}
            <div className='flex flex-col gap-3'>
              <SectionLabel>Status</SectionLabel>
              <ToggleRow
                label='Lender Active'
                description='Inactive lenders stop receiving new leads'
                checked={form.is_active}
                onCheckedChange={(v) => set('is_active', v)}
              />
              <ToggleRow
                label='Auto-Pause Controls'
                description='Cron monitors disbursal ratio and pauses if low'
                checked={form.controls_enabled}
                onCheckedChange={(v) => set('controls_enabled', v)}
              />
            </div>

            <Separator />

            {/* Pause settings */}
            <div className='flex flex-col gap-3'>
              <SectionLabel>Pause Settings</SectionLabel>
              <div className='grid grid-cols-2 gap-3'>
                <div className='flex flex-col gap-1.5'>
                  <Label className='text-xs'>Disbursal Threshold</Label>
                  <div className='flex items-center gap-2'>
                    <Input
                      type='number'
                      step={0.01}
                      min={0}
                      max={1}
                      className='h-9 text-sm'
                      value={form.threshold}
                      onChange={(e) =>
                        set('threshold', parseFloat(e.target.value) || 0)
                      }
                    />
                    <span className='text-xs text-muted-foreground whitespace-nowrap'>
                      = {(form.threshold * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
                {inGrace && (
                  <div className='flex flex-col gap-1.5'>
                    <Label className='text-xs'>
                      Grace Period
                      {graceEndsAt && (
                        <span className='text-muted-foreground font-normal'>
                          {` · ends ${new Date(graceEndsAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}`}
                        </span>
                      )}
                    </Label>
                    <div className='flex items-center gap-2'>
                      <Input
                        type='number'
                        min={0}
                        className='h-9 text-sm'
                        value={form.grace_period_days}
                        onChange={(e) =>
                          set('grace_period_days', Number(e.target.value) || 0)
                        }
                      />
                      <span className='text-muted-foreground text-xs'>
                        days
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <Separator />

            {/* Lead Limits */}
            <div className='flex flex-col gap-3'>
              <div className='flex items-center justify-between'>
                <SectionLabel>Lead Limits</SectionLabel>
                <div className='flex items-center gap-2'>
                  <span className='text-xs'>Enforce limits</span>
                  <Switch
                    checked={form.limits_enabled}
                    onCheckedChange={(v) => set('limits_enabled', v)}
                  />
                </div>
              </div>
              <div className='grid grid-cols-3 gap-3'>
                <div className='flex flex-col gap-1.5'>
                  <Label className='text-xs'>Daily</Label>
                  <Input
                    type='number'
                    min={0}
                    className='h-9 text-sm'
                    value={form.daily}
                    onChange={(e) => set('daily', Number(e.target.value) || 0)}
                  />
                </div>
                <div className='flex flex-col gap-1.5'>
                  <Label className='text-xs'>Weekly</Label>
                  <Input
                    type='number'
                    min={0}
                    className='h-9 text-sm'
                    value={form.weekly}
                    onChange={(e) => set('weekly', Number(e.target.value) || 0)}
                  />
                </div>
                <div className='flex flex-col gap-1.5'>
                  <Label className='text-xs'>Monthly</Label>
                  <Input
                    type='number'
                    min={0}
                    className='h-9 text-sm'
                    value={form.monthly}
                    onChange={(e) =>
                      set('monthly', Number(e.target.value) || 0)
                    }
                  />
                </div>
              </div>
            </div>

            <Separator />

            {/* Lender Details */}
            <div className='flex flex-col gap-3'>
              <SectionLabel>Lender Details</SectionLabel>
              <div className='grid grid-cols-2 gap-3'>
                <div className='flex flex-col gap-1.5'>
                  <Label className='text-xs'>Display Name</Label>
                  <Input
                    className='h-9 text-sm'
                    value={form.title}
                    onChange={(e) => set('title', e.target.value)}
                  />
                </div>
                <div className='flex flex-col gap-1.5'>
                  <Label className='text-xs'>Interest Rate</Label>
                  <Input
                    className='h-9 text-sm'
                    value={form.interest_rate}
                    onChange={(e) => set('interest_rate', e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant='outline' onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              disabled={!hasChanges || saving}
              onClick={() => setShowPreview(true)}
            >
              Review Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ChangePreviewDialog
        open={showPreview}
        onOpenChange={setShowPreview}
        lender={lender}
        original={original}
        updated={form}
        saving={saving}
        onConfirm={() => onSave(lender, original, form)}
        onBack={() => setShowPreview(false)}
      />
    </>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className='text-[11px] font-semibold text-muted-foreground uppercase tracking-wider'>
      {children}
    </span>
  )
}

function ToggleRow({
  label,
  description,
  checked,
  onCheckedChange,
}: {
  label: string
  description: string
  checked: boolean
  onCheckedChange: (v: boolean) => void
}) {
  return (
    <div className='flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2.5'>
      <div className='flex flex-col gap-0.5'>
        <span className='text-sm font-medium'>{label}</span>
        <span className='text-[11px] text-muted-foreground'>{description}</span>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  )
}
