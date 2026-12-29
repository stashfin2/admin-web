import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { fetchProofs } from '../api'
import { getProofError } from '../helpers/disbursal-proof'
import {
  ALL_PROOFS,
  PROOF_FILTER_LABEL,
  PROOF_FILTERS,
  PROOF_PAGE_SIZE,
  PROOF_QUERY_KEY,
  PROOF_STATUS,
  REWARD_STATUS,
  type ProofFilter,
  type ProofListItem,
} from '../schema/disbursal-proof'
import { ProofReviewSheet } from './proof-review-sheet'
import { ProofStatusBadge, RewardStatusBadge } from './proof-status-badge'

export function DisbursalProofs() {
  const [status, setStatus] = useState<ProofFilter>(PROOF_STATUS.INPROGRESS)
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<ProofListItem | null>(null)

  const { data, isLoading, isError, error, isFetching, refetch } = useQuery({
    queryKey: [PROOF_QUERY_KEY.LIST, status, page],
    queryFn: () => fetchProofs({ status, page, limit: PROOF_PAGE_SIZE }),
    retry: false,
    // Fail when offline instead of showing an empty list.
    networkMode: 'always',
    meta: { skipErrorPage: true },
  })

  const total = data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PROOF_PAGE_SIZE))

  // Reviewing the last proof on the last page leaves that page empty.
  useEffect(() => {
    if (data && page > totalPages) setPage(totalPages)
  }, [data, page, totalPages])

  return (
    <div className='mt-4 flex flex-col gap-4'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div className='flex items-center gap-2'>
          <Label htmlFor='proof-status'>Status</Label>
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value as ProofFilter)
              setPage(1)
            }}
          >
            <SelectTrigger id='proof-status' className='w-52'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PROOF_FILTERS.map((value) => (
                <SelectItem key={value} value={value}>
                  {PROOF_FILTER_LABEL[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {data && (
          <span className='text-muted-foreground text-sm'>
            {total} {total === 1 ? 'proof' : 'proofs'}
          </span>
        )}
      </div>

      {isLoading ? (
        <div className='text-muted-foreground py-8 text-center'>
          Loading proofs...
        </div>
      ) : isError ? (
        <div className='flex flex-col items-center gap-3 py-8'>
          <span className='text-red-500'>{getProofError(error).message}</span>
          <Button
            variant='outline'
            size='sm'
            disabled={isFetching}
            onClick={() => refetch()}
          >
            Try again
          </Button>
        </div>
      ) : (
        <>
          <div className='rounded-xl border'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className='pl-4'>Proof ID</TableHead>
                  <TableHead>Customer ID</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Reward / rejection reason</TableHead>
                  <TableHead>Uploaded (IST)</TableHead>
                  <TableHead className='pr-4 text-right'>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.items.length ? (
                  data.items.map((proof) => (
                    <TableRow
                      key={proof.proof_id}
                      className={cn(
                        proof.reward_status === REWARD_STATUS.FAILED &&
                          'bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/30'
                      )}
                    >
                      <TableCell className='pl-4 font-medium'>
                        {proof.proof_id}
                      </TableCell>
                      <TableCell>{proof.customer_id}</TableCell>
                      <TableCell>
                        <ProofStatusBadge status={proof.status} />
                      </TableCell>
                      <TableCell
                        className='max-w-64 truncate'
                        title={proof.rejection_reason ?? undefined}
                      >
                        {proof.reward_status ? (
                          <RewardStatusBadge status={proof.reward_status} />
                        ) : (
                          (proof.rejection_reason ?? '—')
                        )}
                      </TableCell>
                      <TableCell className='text-muted-foreground tabular-nums'>
                        {proof.created_at ?? '—'}
                      </TableCell>
                      <TableCell className='pr-4 text-right'>
                        <Button
                          variant='outline'
                          size='sm'
                          onClick={() => setSelected(proof)}
                        >
                          {proof.status === PROOF_STATUS.INPROGRESS
                            ? 'Review'
                            : 'View'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className='text-muted-foreground h-24 text-center'
                    >
                      {status === ALL_PROOFS
                        ? 'No proofs'
                        : 'No proofs with this status'}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <div className='flex items-center justify-end gap-3 text-sm'>
            <Button
              variant='outline'
              size='sm'
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <span>
              Page {page} of {totalPages}
            </span>
            <Button
              variant='outline'
              size='sm'
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        </>
      )}

      {selected && (
        <ProofReviewSheet
          key={selected.proof_id}
          proof={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}
