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
  /** The files with new links, or null when they couldn't be loaded. */
  onRefresh: () => Promise<ProofFile[] | null>
}) {
  // Keeps its own link, so background refreshes don't reload an open file.
  const [opened, setOpened] = useState<ProofFile | undefined>(files[0])
  // Changing this remounts the viewer, so a failed file is tried again.
  const [version, setVersion] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const [refreshFailed, setRefreshFailed] = useState(false)

  const show = async (file: ProofFile, forceRefresh = false) => {
    let latest: ProofFile | undefined = file
    setRefreshFailed(false)
    if (forceRefresh || Date.now() - fetchedAt > FILE_LINK_MAX_AGE_MS) {
      setOpened(file)
      setRefreshing(true)
      const newFiles = await onRefresh()
      setRefreshing(false)
      latest = newFiles?.find(({ file_id }) => file_id === file.file_id)
      if (!latest) {
        setRefreshFailed(true)
        return
      }
    }
    setOpened(latest)
    setVersion((current) => current + 1)
  }

  if (!opened) {
    return <p className='text-muted-foreground text-sm'>No files uploaded</p>
  }

  return (
    <div className='flex flex-col gap-3'>
      <div className='flex flex-wrap items-center gap-2'>
        {files.map((file, i) => (
          <Button
            key={file.file_id}
            size='sm'
            variant={file.file_id === opened.file_id ? 'default' : 'outline'}
            aria-pressed={file.file_id === opened.file_id}
            disabled={refreshing}
            onClick={() => show(file)}
          >
            {i + 1} · {file.file_type.toUpperCase()}
          </Button>
        ))}
        <Button
          size='sm'
          variant='ghost'
          className='ml-auto'
          disabled={refreshing}
          onClick={() => show(opened, true)}
        >
          <RotateCw /> Reload file
        </Button>
      </div>
      <div className='bg-muted flex h-[60vh] min-h-72 items-center justify-center overflow-auto rounded-lg border'>
        {refreshing ? (
          <span className='text-muted-foreground text-sm'>Loading file...</span>
        ) : refreshFailed ? (
          <FileError />
        ) : (
          <FileViewer key={`${opened.file_id}-${version}`} file={opened} />
        )}
      </div>
    </div>
  )
}

function FileViewer({ file }: { file: ProofFile }) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return <FileError />
  }
  if (file.file_type === PROOF_FILE_TYPE.PDF) {
    return (
      <div className='flex size-full flex-col'>
        <iframe
          src={file.view_url}
          title='Uploaded proof'
          className='w-full flex-1'
        />
        {/* The browser doesn't tell us when a PDF from another site fails. */}
        <span className='text-muted-foreground p-2 text-center text-xs'>
          PDF not opening? Use Reload file.
        </span>
      </div>
    )
  }
  if (
    file.file_type === PROOF_FILE_TYPE.JPG ||
    file.file_type === PROOF_FILE_TYPE.PNG
  ) {
    return (
      <img
        src={file.view_url}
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

function FileError() {
  return (
    <span className='p-4 text-center text-sm text-red-500'>
      This file couldn't be loaded. Use Reload file to try again.
    </span>
  )
}
