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
import { Settings } from './Settings'
import { Dashboard } from './Dashboard'
import { ImportFiles } from './ImportFiles'
import { ReviewQueue } from './ReviewQueue'
import { VocabularyLibrary } from './VocabularyLibrary'
import { Select } from './Select'
import { samplePage, partOptions, info } from '@repo/shared/catalog'
import { MarkdownPreview, MarkdownEditor } from './MarkdownEditor'
import { AdminLayout, PageHeader } from './AdminLayout'
import { Button } from './Button'

export function AddVocabulary({
  value,
  onChange,
  onCancel,
  busy,
  onDraft,
  onSave,
  onApprove,
  dirty,
  notice,
  error,
  name,
  onName,
  part,
  onPart,
}: AddProps) {
  const { word, filename } = identify(value, name)
  const title = word || 'Add Vocabulary'
  const status = filename + (dirty ? '  •  Unsaved changes' : '')
  return (
    <div className="font-field">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-auto">
          <h1 className="break-words text-3xl font-action text-ink">{title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-base text-muted">
            <label className="flex items-center gap-2 text-sm">
              Word name
              <input
                className="h-11 w-48 max-w-full rounded-control border border-border bg-surface px-3 text-base text-ink focus-visible:outline-focus"
                placeholder="Word name"
                readOnly={busy}
                value={name}
                onChange={(e) => onName(e.target.value)}
              />
            </label>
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
          {onDraft && (
            <Button compact size="medium" variant="outline" disabled={busy} onClick={onDraft}>
              Save draft
            </Button>
          )}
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
      {onPart && (
        <div className="mb-4 w-52">
          <Select
            variant="filter"
            disabled={busy}
            label="Part of speech"
            options={partOptions}
            value={part ?? ''}
            onChange={onPart}
          />
        </div>
      )}
      <MarkdownEditor readOnly={busy} value={value} onChange={onChange} />
    </div>
  )
}

export function VocabularyWorkspace({ initial, client, samples, startInReview }: WorkspaceProps) {
  const [preview] = useState(() => new VocabularyClient(undefined, initial, samples, startInReview))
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
  const { rows, total } = client
    ? { rows: review ? s.pending : s.published, total: s.total }
    : samplePage(
        review ? s.pending : [...s.published, ...s.pending],
        s.filters,
        query,
        s.pageNumber
      )
  const selected = s.preview?.draft
  const header = (
    <PageHeader
      title={review ? 'Review Queue' : 'Vocabulary Library'}
      description={
        s.loading
          ? 'Loading…'
          : total.toLocaleString('en-US') +
            (review
              ? ' awaiting review'
              : (total === 1 ? ' word' : ' words') + ' in your local collection')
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
      part={s.draft.partOfSpeech}
      onPart={(partOfSpeech) => dispatch({ edit: { partOfSpeech } })}
      onName={(name) => dispatch({ edit: { name } })}
      onChange={(text) => dispatch({ edit: { text } })}
      onCancel={() => go(s.origin)}
      onApprove={() => {
        dispatch({ commit: 'approve' })
      }}
      onDraft={() => dispatch({ commit: 'draft' })}
      onSave={() => dispatch({ commit: 'save' })}
      dirty={dirty}
      notice={client ? s.notice : s.notice ? s.notice + ' · Session only' : ''}
      error={s.error}
    />
  )
  const list = selected ? (
    <div className="space-y-6">
      <PageHeader
        title={info(selected).word}
        description={info(selected).filename}
        action={
          <div className="flex flex-row gap-2">
            <Button compact variant="outline" onClick={store.closePreview}>
              Back
            </Button>
            <Button compact onClick={() => store.open(selected, 'edit')}>
              Edit
            </Button>
          </div>
        }
      />
      {s.error && (
        <p role="alert" className="text-error">
          {s.error}
        </p>
      )}
      <div className="rounded-card bg-surface border border-border">
        {s.preview?.source ? (
          <pre className="p-6 whitespace-pre-wrap break-words">{selected.text}</pre>
        ) : (
          <MarkdownPreview value={selected.text} />
        )}
      </div>
    </div>
  ) : (
    <div className="space-y-8">
      {header}
      {s.notice && (
        <p role="status" className="text-success">
          {s.notice}
        </p>
      )}
      <VocabularyLibrary
        key={s.page}
        rows={rows}
        total={total}
        query={query}
        filters={s.filters}
        page={s.pageNumber}
        review={review}
        demo={!client}
        busy={s.busy}
        loading={s.loading}
        error={s.error}
        onChange={store.filter}
        onSearch={store.search}
        onPage={store.load}
        open={store.open}
      />
    </div>
  )
  return (
    <AdminLayout
      workspace="Local workspace"
      user={{ name: s.account || 'Raja Abathsagayam' }}
      items={client ? [...sections, { id: 'logout', label: 'Sign out' }] : sections}
      activeId={s.page}
      onNavigate={(id) => {
        if (s.preview && id === s.page) store.closePreview()
        else if (id !== s.page) go(id as Screen | 'logout')
      }}
      search={
        s.page === 'settings'
          ? undefined
          : {
              value: query,
              onChange: setQuery,
              onSearch: () => {
                if (s.page === 'dashboard' || s.page === 'add' || s.page === 'import')
                  go('library', undefined, query)
                else if (!s.busy) store.load(1)
              },
            }
      }
    >
      {s.warning && (
        <div role="alert" className="mb-3 flex items-center gap-4 text-error">
          {s.warning}
          <Button compact onClick={store.retrySync}>
            Retry file sync
          </Button>
        </div>
      )}
      {s.page === 'add' ? (
        editor
      ) : s.page === 'settings' ? (
        <Settings store={store} />
      ) : s.page === 'dashboard' ? (
        <Dashboard store={store} />
      ) : s.page === 'import' ? (
        <ImportFiles store={store} />
      ) : review ? (
        <ReviewQueue store={store} />
      ) : (
        list
      )}
    </AdminLayout>
  )
}
