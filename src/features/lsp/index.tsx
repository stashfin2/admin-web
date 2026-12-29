import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { toast } from 'sonner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import {
  fetchLenders,
  toggleActive,
  updateControls,
  updateThreshold,
  updateLimits,
  updateDetails,
  resumeLender,
} from './api'
import { isLenderInGrace } from './lender-state'
import { DisbursalProofs } from './components/disbursal-proofs'
import { LenderCard } from './components/lender-card'
import { EditLenderModal } from './components/edit-lender-modal'
import type { Lender, EditFormState } from './types'

export default function LSP() {
  const queryClient = useQueryClient()

  const [editingLender, setEditingLender] = useState<Lender | null>(null)
  const [saving, setSaving] = useState(false)

  const { data: lenders = [], isLoading, isError, error } = useQuery({
    queryKey: ['lsp-lenders'],
    queryFn: fetchLenders,
    // Shown in the Lenders tab; the error page would also close an open proof.
    meta: { skipErrorPage: true },
  })

  const activeLenders = lenders.filter((l) => l.is_active && !l.rate_limit_config?.pause?.is_paused)
  const pausedLenders = lenders.filter((l) => l.rate_limit_config?.pause?.is_paused)

  const handleSave = async (
    lender: Lender,
    original: EditFormState,
    updated: EditFormState
  ) => {
    setSaving(true)
    try {
      const id = lender.lender_id
      const promises: Promise<unknown>[] = []

      if (original.is_active !== updated.is_active) {
        promises.push(toggleActive(id, updated.is_active))
      }
      if (original.controls_enabled !== updated.controls_enabled) {
        promises.push(updateControls(id, updated.controls_enabled))
      }
      if (original.threshold !== updated.threshold) {
        promises.push(updateThreshold(id, updated.threshold))
      }
      if (isLenderInGrace(lender) && original.grace_period_days !== updated.grace_period_days) {
        promises.push(resumeLender(id, updated.grace_period_days))
      }
      if (
        original.daily !== updated.daily ||
        original.weekly !== updated.weekly ||
        original.monthly !== updated.monthly ||
        original.limits_enabled !== updated.limits_enabled
      ) {
        promises.push(
          updateLimits(id, {
            daily: updated.daily,
            weekly: updated.weekly,
            monthly: updated.monthly,
            enabled: updated.limits_enabled,
          })
        )
      }
      if (original.title !== updated.title || original.interest_rate !== updated.interest_rate) {
        promises.push(
          updateDetails(id, {
            title: updated.title,
            interest_rate: updated.interest_rate,
          })
        )
      }

      await Promise.all(promises)
      toast.success(`${lender.metadata?.title || lender.lender_name} updated`)
      queryClient.invalidateQueries({ queryKey: ['lsp-lenders'] })
      setEditingLender(null)
    } catch (err) {
      const msg = isAxiosError(err)
        ? err.response?.data?.message ?? err.message
        : 'Save failed'
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const getErrorMessage = (err: unknown): string => {
    if (isAxiosError(err)) return err.response?.data?.message ?? err.message
    if (err instanceof Error) return err.message
    return 'An unknown error occurred'
  }

  return (
    <div>
      <Header>
        <Search />
        <div className='ml-auto flex items-center gap-4'>
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <Main>
        <div className='mb-2 flex flex-wrap items-center justify-between space-y-2 gap-x-4'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>LSP</h2>
            <p className='text-muted-foreground'>
              Manage lender configurations, auto-pause settings, lead
              distribution limits, and disbursal proofs.
            </p>
          </div>
        </div>

        <Tabs defaultValue='lenders'>
          <TabsList>
            <TabsTrigger value='lenders'>Lenders</TabsTrigger>
            <TabsTrigger value='disbursal-proofs'>Disbursal Proofs</TabsTrigger>
          </TabsList>
          <TabsContent value='lenders'>
            {/* Summary stats */}
            <div className='grid grid-cols-3 gap-4 my-6'>
              <StatTile label='Total Lenders' value={lenders.length} />
              <StatTile
                label='Active'
                value={activeLenders.length}
                className='text-green-600 dark:text-green-400'
              />
              <StatTile
                label='Paused'
                value={pausedLenders.length}
                className='text-amber-600 dark:text-amber-400'
              />
            </div>

            {/* Lender cards */}
            {isLoading ? (
              <div className='text-muted-foreground py-8 text-center'>
                Loading lenders...
              </div>
            ) : isError ? (
              <div className='text-red-500 py-8 text-center'>
                Error: {getErrorMessage(error)}
              </div>
            ) : lenders.length === 0 ? (
              <div className='text-muted-foreground py-8 text-center'>
                No lenders found
              </div>
            ) : (
              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                {lenders.map((lender) => (
                  <LenderCard
                    key={lender.lender_id}
                    lender={lender}
                    onEdit={setEditingLender}
                  />
                ))}
              </div>
            )}
          </TabsContent>
          <TabsContent value='disbursal-proofs'>
            <DisbursalProofs />
          </TabsContent>
        </Tabs>

        {/* Edit modal */}
        {editingLender && (
          <EditLenderModal
            lender={editingLender}
            open={!!editingLender}
            onOpenChange={(open) => {
              if (!open) setEditingLender(null)
            }}
            onSave={handleSave}
            onResumed={() => {
              toast.success(`${editingLender.metadata?.title || editingLender.lender_name} resumed`)
              queryClient.invalidateQueries({ queryKey: ['lsp-lenders'] })
            }}
            saving={saving}
          />
        )}
      </Main>
    </div>
  )
}

function StatTile({
  label,
  value,
  className,
}: {
  label: string
  value: number
  className?: string
}) {
  return (
    <div className='bg-card rounded-xl border p-5 flex flex-col gap-1'>
      <span className='text-xs font-medium text-muted-foreground'>{label}</span>
      <span className={`text-3xl font-bold tabular-nums ${className ?? ''}`}>
        {value}
      </span>
    </div>
  )
}
