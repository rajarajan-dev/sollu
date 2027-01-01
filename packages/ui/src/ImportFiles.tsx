import { useRef, useState, useSyncExternalStore } from 'react'
import type { VocabularyClient } from '@repo/shared/vocabulary'
import { Button } from './Button'
import { PageHeader } from './AdminLayout'

export function ImportFiles({ store }: { store: VocabularyClient }) {
  const { busy, batch, error, notice } = useSyncExternalStore(store.subscribe, store.snapshot)
  const summary = store.importSummary()
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  return (
    <div className="space-y-8 font-field text-ink">
      <PageHeader
        title="Import Files"
        description="Add one or more Markdown files to your library."
      />
      <section className="rounded-card border border-border bg-surface p-4 md:p-8">
        <div
          onDragOver={(e) => {
            e.preventDefault()
            if (!busy) setOver(true)
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setOver(false)
            void store.selectFiles(Array.from(e.dataTransfer.files))
          }}
          className={
            'flex min-h-[264px] flex-col items-center justify-center rounded-control bg-selected p-6 text-center ' +
            (over ? 'ring-2 ring-primary' : '')
          }
        >
          <h2 className="text-2xl font-action">Drop Markdown files here</h2>
          <p className="mt-5 mb-9 text-muted">Select multiple .md files from your device</p>
          <input
            ref={input}
            hidden
            type="file"
            multiple
            accept=".md"
            aria-label="Markdown files"
            disabled={busy}
            onChange={(e) => {
              void store.selectFiles(Array.from(e.target.files ?? []))
              e.target.value = ''
            }}
          />
          <Button disabled={busy} onClick={() => input.current?.click()}>
            Choose files
          </Button>
        </div>
      </section>
      <section
        aria-live="polite"
        className="rounded-card border border-border bg-surface p-5 md:p-8"
      >
        {notice ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{notice}</span>
            <Button variant="outline" onClick={() => store.dispatch({ go: 'review' })}>
              Review Queue
            </Button>
          </div>
        ) : (
          <>
            <h2 className="text-[22px] font-action">{summary.selected}</h2>
            <h3 className="mt-8 font-button text-[17px]">{summary.duplicateCount}</h3>
            {summary.names && <p className="mt-4 break-words text-muted">{summary.names}</p>}
            <fieldset
              disabled={busy}
              className="mt-8 flex flex-wrap gap-x-12 font-button text-primary"
            >
              <legend className="sr-only">Duplicate handling</legend>
              {['Skip duplicates', 'Replace existing files'].map((label, i) => (
                <label key={label} className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input
                    className="accent-current"
                    type="radio"
                    name="duplicates"
                    checked={batch.replace === !!i}
                    onChange={() => store.setReplace(!!i)}
                  />
                  {label}
                </label>
              ))}
            </fieldset>
            {summary.repeated && <p>Only the first file for each word in this batch is used.</p>}
            <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-muted">
                {batch.progress || 'Imports go to the Review Queue for approval.'}
              </p>
              <Button disabled={summary.disabled} onClick={store.importFiles}>
                {summary.action}
              </Button>
            </div>
          </>
        )}
        {(error || batch.errors.length > 0) && (
          <p role="alert" className="mt-4 whitespace-pre-line break-words text-error">
            {[error, ...batch.errors].filter(Boolean).join('\n')}
          </p>
        )}
      </section>
    </div>
  )
}
