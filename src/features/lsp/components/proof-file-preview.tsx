import { useState } from 'react'
import { RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  FILE_LINK_MAX_AGE_MS,
  PROOF_FILE_TYPE,
  type ProofFile,
} from '../schema/disbursal-proof'

export function ProofFilePreview({
  files,
  fetchedAt,
  onRefresh,
}: {
  files: ProofFile[]
  fetchedAt: number
  onRefresh: () => Promise<unknown>
}) {
  const [index, setIndex] = useState(0)
  // Changing this remounts the viewer, so it picks up the newest link.
  const [version, setVersion] = useState(0)
  const [refreshing, setRefreshing] = useState(false)

  const show = async (next: number, forceRefresh = false) => {
    setIndex(next)
    if (forceRefresh || Date.now() - fetchedAt > FILE_LINK_MAX_AGE_MS) {
      setRefreshing(true)
      await onRefresh()
      setRefreshing(false)
    }
    setVersion((current) => current + 1)
  }

  const file = files[index]
  if (!file) {
    return <p className='text-muted-foreground text-sm'>No files uploaded</p>
  }

  return (
    <div className='flex flex-col gap-3'>
      <div className='flex flex-wrap items-center gap-2'>
        {files.map(({ file_id, file_type }, i) => (
          <Button
            key={file_id}
            size='sm'
            variant={i === index ? 'default' : 'outline'}
            aria-pressed={i === index}
            disabled={refreshing}
            onClick={() => show(i)}
          >
            {i + 1} · {file_type.toUpperCase()}
          </Button>
        ))}
        <Button
          size='sm'
          variant='ghost'
          className='ml-auto'
          disabled={refreshing}
          onClick={() => show(index, true)}
        >
          <RotateCw /> Reload file
        </Button>
      </div>
      <div className='bg-muted flex h-[60vh] min-h-72 items-center justify-center overflow-auto rounded-lg border'>
        {refreshing ? (
          <span className='text-muted-foreground text-sm'>Loading file...</span>
        ) : (
          <FileViewer key={`${file.file_id}-${version}`} file={file} />
        )}
      </div>
    </div>
  )
}

function FileViewer({ file }: { file: ProofFile }) {
  // Keep the first link, so background refreshes don't reload an open file.
  const [url] = useState(file.view_url)
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <span className='p-4 text-center text-sm text-red-500'>
        This file couldn't be loaded. Use Reload file to try again.
      </span>
    )
  }
  if (file.file_type === PROOF_FILE_TYPE.PDF) {
    return <iframe src={url} title='Uploaded proof' className='size-full' />
  }
  if (
    file.file_type === PROOF_FILE_TYPE.JPG ||
    file.file_type === PROOF_FILE_TYPE.PNG
  ) {
    return (
      <img
        src={url}
        alt='Uploaded proof'
        className='max-h-full max-w-full object-contain'
        onError={() => setFailed(true)}
      />
    )
  }
  return (
    <span className='text-muted-foreground text-sm'>
      This file type can't be previewed
    </span>
  )
}
