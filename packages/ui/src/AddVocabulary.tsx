import { useState, useReducer } from 'react'

import {
  identify,
  isDirty,
  startEditor,
  editorState,
  sections,
  type Draft,
  type AddProps,
  type Screen,
} from '@repo/shared/editor'
import { MarkdownEditor } from './MarkdownEditor'
import { AdminLayout, PageHeader } from './AdminLayout'
import { Button } from './Button'

export function AddVocabulary({
  value,
  onChange,
  onCancel,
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
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            compact
            size="medium"
            variant="outline"
            className="sm:min-w-[120px] !text-ink !border-transparent"
            onClick={onSave}
          >
            Save
          </Button>
          <Button compact size="medium" className="sm:min-w-[160px]" onClick={onApprove}>
            Approve
          </Button>
        </div>
      </div>
      {(error || notice) && (
        <p role="status" className={'mb-3 ' + (error ? 'text-error' : 'text-success')}>
          {error || notice}
        </p>
      )}
      <MarkdownEditor value={value} onChange={onChange} />
    </div>
  )
}

export function VocabularyWorkspace({ initial }: { initial?: string }) {
  const [s, dispatch] = useReducer(editorState, initial, startEditor)
  const [query, setQuery] = useState('')
  const dirty = isDirty(s)
  function go(page: Screen, draft?: Draft, search = '') {
    const leave = () => {
      setQuery(search)
      dispatch({ go: page, draft })
    }
    if (!dirty) return leave()
    if (window.confirm('Discard unsaved changes? Your last saved version will be kept.')) leave()
  }
  const review = s.page === 'review'
  const rows = (review ? s.pending : s.published).filter((d) =>
    (d.name + ' ' + d.text).toLowerCase().includes(query.toLowerCase())
  )
  const header = (
    <PageHeader
      title={review ? 'Review Queue' : 'Vocabulary Library'}
      description="Local preview · Entries clear on reload"
      action={
        <Button compact icon="plus" onClick={() => go('add')}>
          Add vocabulary
        </Button>
      }
    />
  )
  const editor = (
    <AddVocabulary
      value={s.draft.text}
      name={s.draft.name}
      onName={(name) => dispatch({ edit: { name } })}
      onChange={(text) => dispatch({ edit: { text } })}
      onCancel={() => go(s.pending.includes(s.saved) ? 'review' : 'library')}
      onApprove={() => {
        setQuery('')
        dispatch({ commit: 'approve' })
      }}
      onSave={() => dispatch({ commit: 'save' })}
      dirty={dirty}
      notice={s.notice ? s.notice + ' · Session only' : ''}
      error={s.error}
    />
  )
  const list = (
    <div className="space-y-5 font-field">
      {header}
      {s.notice && (
        <p role="status" className="text-success">
          {s.notice}
        </p>
      )}
      {!rows.length && (
        <p className="text-muted">
          {query ? 'No matches' : review ? 'No pending entries' : 'No approved entries'}
        </p>
      )}
      {rows.map((d) => {
        const info = identify(d.text, d.name)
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
      user={{ name: 'Raja Abathsagayam' }}
      items={sections}
      activeId={s.page}
      onNavigate={(id) => {
        if (id !== s.page) go(id as Screen)
      }}
      search={{
        value: query,
        onChange: setQuery,
        onSearch: () => {
          if (s.page === 'add') go('library', undefined, query)
        },
      }}
    >
      {s.page === 'add' ? editor : list}
    </AdminLayout>
  )
}
