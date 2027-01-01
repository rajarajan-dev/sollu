import { useState, useSyncExternalStore } from 'react'

import {
  identify,
  isDirty,
  sections,
  type Draft,
  type AddProps,
  type Screen,
} from '@repo/shared/editor'
import { VocabularyClient, type WorkspaceProps } from '@repo/shared/vocabulary'
import { MarkdownEditor } from './MarkdownEditor'
import { AdminLayout, PageHeader } from './AdminLayout'
import { Button } from './Button'

export function AddVocabulary({
  value,
  onChange,
  onCancel,
  busy,
  onSave,
  onApprove,
  dirty,
  notice,
  error,
  name,
  onName,
}: AddProps) {
  const { word, filename } = identify(value, name)
  const automatic = identify(value).word
  const title = word || 'Add Vocabulary'
  const status = filename + (dirty ? '  •  Unsaved changes' : '')
  return (
    <div className="font-field">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-auto">
          <h1 className="break-words text-3xl font-action text-ink">{title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-base text-muted">
            {!automatic && (
              <>
                <input
                  aria-label="Word name"
                  className="w-28 rounded-control placeholder:text-muted focus-visible:outline-focus"
                  placeholder="Word name"
                  readOnly={busy}
                  value={name}
                  onChange={(e) => onName(e.target.value)}
                />
                <span>/</span>
              </>
            )}
            <span className="break-all">{filename ? status : 'filename.md'}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 sm:gap-4">
          <Button
            compact
            size="medium"
            variant="outline"
            className="sm:min-w-[120px] !text-ink !border-transparent"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            compact
            size="medium"
            variant="outline"
            className="sm:min-w-[120px] !text-ink !border-transparent"
            disabled={busy}
            onClick={onSave}
          >
            Save
          </Button>
          <Button
            compact
            size="medium"
            className="sm:min-w-[160px]"
            disabled={busy}
            onClick={onApprove}
          >
            Approve
          </Button>
        </div>
      </div>
      {(error || notice) && (
        <p role="status" className={'mb-3 ' + (error ? 'text-error' : 'text-success')}>
          {error || notice}
        </p>
      )}
      <MarkdownEditor readOnly={busy} value={value} onChange={onChange} />
    </div>
  )
}

export function VocabularyWorkspace({ initial, client }: WorkspaceProps) {
  const [preview] = useState(() => new VocabularyClient(undefined, initial))
  const store = client ?? preview
  const s = useSyncExternalStore(store.subscribe, store.snapshot)
  const { dispatch, search: setQuery } = store
  const { query } = s
  const dirty = isDirty(s)
  function go(page: Screen | 'logout', draft?: Draft, search = '') {
    if (s.busy) return
    const leave = () => (page === 'logout' ? store.logout() : dispatch({ go: page, draft }, search))
    if (!dirty) return leave()
    if (window.confirm('Discard unsaved changes? Your last saved version will be kept.')) leave()
  }
  const review = s.page === 'review'
  const data = review ? s.pending : s.published
  const rows = s.loading
    ? []
    : client
      ? data
      : data.filter((d) => (d.name + ' ' + d.text).toLowerCase().includes(query.toLowerCase()))
  const header = (
    <PageHeader
      title={review ? 'Review Queue' : 'Vocabulary Library'}
      description={
        client
          ? s.loading
            ? 'Loading…'
            : s.total === 1
              ? '1 entry'
              : s.total + ' entries'
          : 'Local preview · Entries clear on reload'
      }
      action={
        <Button compact icon="plus" onClick={() => go('add')}>
          Add vocabulary
        </Button>
      }
    />
  )
  const editor = (
    <AddVocabulary
      busy={s.busy}
      value={s.draft.text}
      name={s.draft.name}
      onName={(name) => dispatch({ edit: { name } })}
      onChange={(text) => dispatch({ edit: { text } })}
      onCancel={() => go(s.saved.id || s.pending.includes(s.saved) ? 'review' : 'library')}
      onApprove={() => {
        dispatch({ commit: 'approve' })
      }}
      onSave={() => dispatch({ commit: 'save' })}
      dirty={dirty}
      notice={client ? s.notice : s.notice ? s.notice + ' · Session only' : ''}
      error={s.error}
    />
  )
  const list = (
    <div className="space-y-5 font-field">
      {header}
      {s.error && (
        <p role="alert" className="text-error">
          {s.error}
        </p>
      )}
      {client && (
        <div className="flex flex-wrap gap-2">
          {s.pageNumber > 1 && (
            <Button
              compact
              disabled={s.loading || s.busy}
              onClick={() => store.load(s.pageNumber - 1)}
            >
              Previous
            </Button>
          )}
          <Button
            compact
            variant="outline"
            disabled={s.loading || s.busy}
            onClick={() => store.load()}
          >
            Refresh
          </Button>
          {store.next && (
            <Button
              compact
              disabled={s.loading || s.busy}
              onClick={() => store.load(s.pageNumber + 1)}
            >
              Next
            </Button>
          )}
        </div>
      )}
      {s.notice && (
        <p role="status" className="text-success">
          {s.notice}
        </p>
      )}
      {!s.loading && !s.error && !rows.length && (
        <p className="text-muted">
          {query ? 'No matches' : review ? 'No pending entries' : 'No approved entries'}
        </p>
      )}
      {rows.map((d) => {
        const info = d.filename ? { word: d.name, filename: d.filename } : identify(d.text, d.name)
        return (
          <div
            key={info.filename}
            className="flex flex-wrap items-center justify-between gap-3 rounded-control bg-surface px-5 py-4"
          >
            {review ? (
              <button
                type="button"
                className="text-primary font-action hover:underline"
                onClick={() => go('add', d)}
              >
                {info.word}
              </button>
            ) : (
              <strong>{info.word}</strong>
            )}
            <span className="text-muted">{info.filename}</span>
          </div>
        )
      })}
    </div>
  )
  return (
    <AdminLayout
      workspace="Local workspace"
      user={{ name: s.account || 'Raja Abathsagayam' }}
      items={client ? [...sections, { id: 'logout', label: 'Sign out' }] : sections}
      activeId={s.page}
      onNavigate={(id) => {
        if (id !== s.page) go(id as Screen | 'logout')
      }}
      search={{
        value: query,
        onChange: setQuery,
        onSearch: () => {
          if (s.page === 'add') go('library', undefined, query)
          else if (!s.busy) store.load(1)
        },
      }}
    >
      {s.warning && (
        <div role="alert" className="mb-3 flex items-center gap-4 text-error">
          {s.warning}
          <Button compact onClick={store.retrySync}>
            Retry file sync
          </Button>
        </div>
      )}
      {s.page === 'add' ? editor : list}
    </AdminLayout>
  )
}
