import { useState, useSyncExternalStore } from 'react'
import {
  backupLabel,
  restoreWarning,
  destination,
  fileSize,
  usageLabel,
  type VocabularyClient,
} from '@repo/shared/vocabulary'
import { TextField } from './TextField'
import { Button } from './Button'
import { PageHeader } from './AdminLayout'
export function Settings({ store }: { store: VocabularyClient }) {
  const {
    loading,
    error,
    busy,
    notice,
    migrationError,
    backups,
    backupError,
    backupNotice,
    operation,
  } = useSyncExternalStore(store.subscribe, store.snapshot)
  const data = store.storageData()
  const [history, setHistory] = useState(false)
  const [selected, select] = useState('')
  const chosen = backups.find((b) => b.id === selected)
  function cancelRestore() {
    setHistory(false)
    select('')
  }
  async function restore() {
    if (chosen && (await store.saveBackup(chosen))) cancelRestore()
  }
  const last = backups[0]
    ? 'Last backup ' + new Date(backups[0].createdAt).toLocaleString()
    : 'No backups yet'
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [folder, setFolder] = useState('')
  const target = data ? destination(data.parent, folder) : ''
  const valid = !!target && target !== data?.directory
  function reset() {
    setEditing(false)
    setFolder('')
  }
  async function confirm() {
    if (await store.changeFolder(folder)) reset()
  }
  const explanation =
    'Choose a new or empty folder on the server. Pause direct edits until verification finishes. Originals will stay in place.'
  const confirmation = valid
    ? 'Copy and verify ' +
      data?.files +
      ' Markdown ' +
      (data?.files === 1 ? 'file' : 'files') +
      ' to ' +
      target
    : ''
  const issue = folder && !valid ? 'Enter a different folder name without slashes.' : undefined
  const toggle = open ? 'Hide details' : 'View details'
  const card = 'rounded-card border border-border bg-surface px-5 sm:px-8 py-5'
  const row = 'flex flex-wrap items-center justify-between gap-4 min-h-[70px]'
  const title = 'font-button text-lg text-ink mb-3'
  return (
    <div className="font-field text-muted">
      <PageHeader title="Settings" description="Manage local files and workspace preferences." />
      <div className="mt-8 space-y-4">
        {error ? (
          <div role="alert" className={card}>
            <p className="text-error mb-4">{error}</p>
            <Button compact onClick={() => store.load()}>
              Retry
            </Button>
          </div>
        ) : loading || !data ? (
          <p role="status">Checking storage…</p>
        ) : (
          <>
            <section className={card}>
              <div className={row}>
                <div className="min-w-0">
                  <h2 className={title}>Storage directory</h2>
                  <p className="break-all">{data.directory}</p>
                </div>
                <Button
                  variant="outline"
                  compact
                  size="medium"
                  className="!bg-background !text-ink !border-transparent sm:min-w-[184px]"
                  disabled={editing || busy || history}
                  onClick={() => setEditing(true)}
                >
                  Change folder
                </Button>
              </div>
              {editing && (
                <div className="mt-4 space-y-4 border-t border-border pt-5">
                  <p>{explanation}</p>
                  <p className="break-all">Parent folder · {data.parent}</p>
                  <div className="max-w-lg">
                    <TextField
                      label="Folder name"
                      value={folder}
                      disabled={busy}
                      autoComplete="off"
                      onChange={(e) => setFolder(e.target.value)}
                      error={issue}
                    />
                  </div>
                  {confirmation && (
                    <p className="break-all text-ink" aria-live="polite">
                      {confirmation}
                    </p>
                  )}
                  {migrationError && (
                    <p role="alert" className="text-error">
                      {migrationError}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3">
                    <Button variant="outline" disabled={busy} onClick={reset}>
                      Cancel
                    </Button>
                    <Button disabled={!valid || busy} onClick={confirm}>
                      {busy ? 'Copying and verifying…' : 'Copy and switch'}
                    </Button>
                  </div>
                </div>
              )}
              {notice && !editing && (
                <p role="status" className="mt-3 break-all text-success">
                  {notice}
                </p>
              )}
            </section>
            <section className={card}>
              <div className={row}>
                <div>
                  <h2 className={title}>Storage usage</h2>
                  <p>{usageLabel(data)}</p>
                  <button
                    className="mt-2 text-sm font-button text-primary"
                    disabled={busy}
                    onClick={() => {
                      reset()
                      void store.load()
                    }}
                  >
                    Refresh usage
                  </button>
                </div>
                <Button
                  variant="outline"
                  compact
                  size="medium"
                  className="!bg-background !text-ink !border-transparent sm:min-w-[184px]"
                  aria-expanded={open}
                  onClick={() => setOpen(!open)}
                >
                  {toggle}
                </Button>
              </div>
              {open && (
                <div className="mt-5 grid gap-8 border-t border-border pt-5 lg:grid-cols-2">
                  {data.files === 0 ? (
                    <p>No Markdown files in the vocabulary folders.</p>
                  ) : (
                    <>
                      <div>
                        <h3 className="font-button text-ink">By folder</h3>
                        {data.folders.map((f) => (
                          <p className="mt-3 flex justify-between gap-4" key={f.name}>
                            <span>{f.name}</span>
                            {usageLabel(f)}
                          </p>
                        ))}
                      </div>
                      <div>
                        <h3 className="font-button text-ink">Largest Markdown files</h3>
                        {data.largest.map((f) => (
                          <p key={f.name} className="mt-3 flex justify-between gap-4">
                            <span className="break-all">{f.name}</span>
                            <span className="shrink-0">{fileSize(f.bytes)}</span>
                          </p>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </section>
            <section className={card}>
              <div className={row}>
                <div>
                  <h2 className={title}>Backups</h2>
                  <p>{last}</p>
                </div>
                {!history && (
                  <div className="flex flex-wrap gap-4">
                    <Button
                      variant="outline"
                      compact
                      size="medium"
                      className="!bg-background !text-ink !border-transparent sm:min-w-[160px]"
                      disabled={busy || editing || !backups.length}
                      onClick={() => setHistory(true)}
                    >
                      Restore
                    </Button>
                    <Button
                      variant="outline"
                      compact
                      size="medium"
                      className="!bg-background !text-ink !border-transparent sm:min-w-[184px]"
                      disabled={busy || editing}
                      onClick={() => store.saveBackup()}
                    >
                      {operation === 'backup' ? 'Backing up…' : 'Back up now'}
                    </Button>
                  </div>
                )}
              </div>
              {history && (
                <div className="mt-4 space-y-4 border-t border-border pt-5">
                  <fieldset className="max-h-64 overflow-auto">
                    <legend className="font-button text-ink">Choose a backup</legend>
                    {backups.map((b) => (
                      <label className="flex gap-3 py-3 cursor-pointer" key={b.id}>
                        <input
                          type="radio"
                          name="snapshot"
                          className="accent-primary"
                          disabled={busy}
                          checked={b.id === selected}
                          onChange={() => select(b.id)}
                        />
                        {backupLabel(b)}
                      </label>
                    ))}
                  </fieldset>
                  {chosen && <p className="text-ink">{restoreWarning}</p>}
                  <div className="flex flex-wrap gap-3">
                    <Button variant="outline" disabled={busy} onClick={cancelRestore}>
                      Cancel
                    </Button>
                    <Button disabled={busy || !chosen} onClick={restore}>
                      {operation === 'restore' ? 'Restoring…' : 'Confirm restore'}
                    </Button>
                  </div>
                </div>
              )}
              {backupError && (
                <p role="alert" className="text-error mt-3">
                  {backupError}
                </p>
              )}
              {backupNotice && !history && (
                <p role="status" className="text-success mt-3">
                  {backupNotice}
                </p>
              )}
            </section>
          </>
        )}
        <section className={card}>
          <div className={row}>
            <div>
              <h2 className={title}>Cloud storage</h2>
              <p>Sync across devices</p>
            </div>
            <span className="rounded-control bg-background text-ink text-sm font-button text-center py-3 px-5 sm:min-w-[184px]">
              Coming soon
            </span>
          </div>
        </section>
      </div>
    </div>
  )
}
