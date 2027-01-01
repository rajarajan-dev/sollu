import { useEffect, useState, useSyncExternalStore } from 'react'
import { info } from '@repo/shared/catalog'
import type { Draft } from '@repo/shared/editor'
import type { VocabularyClient } from '@repo/shared/vocabulary'
import { Button } from './Button'
import { Checkbox } from './Checkbox'
import { Badge } from './Badge'
import { PageHeader } from './AdminLayout'
import { MarkdownPreview } from './MarkdownEditor'
import { Pagination } from './Pagination'

export function ReviewQueue({ store }: { store: VocabularyClient }) {
  const s = useSyncExternalStore(store.subscribe, store.snapshot)
  const { rows, total } = store.queue()
  const [focus, setFocus] = useState('')
  const [detail, setDetail] = useState<Draft>()
  const [failure, setFailure] = useState('')
  const active = rows.find((d) => info(d).id === focus) ?? rows[0]
  const disabled = s.loading || s.busy
  useEffect(() => {
    let live = true
    setDetail(undefined)
    setFailure('')
    if (active && !s.loading)
      store.reviewDetail(active).then(
        (d) => {
          if (live) setDetail(d)
        },
        (e) => {
          if (live) setFailure(e.message)
        }
      )
    return () => {
      live = false
    }
  }, [store, active, s.loading])
  const ready =
    active && detail && info(detail).id === info(active).id && detail.version === active.version
  const count =
    total.toLocaleString('en-US') + (total === 1 ? ' pending entry' : ' pending entries')
  const message = s.loading
    ? 'Loading queue…'
    : s.error || (!rows.length ? (s.query ? 'No matching entries' : 'No pending entries') : '')
  const pagination =
    total > s.filters.pageSize ? (
      <Pagination
        page={s.pageNumber}
        total={total}
        pageSize={s.filters.pageSize}
        disabled={disabled}
        onPageChange={(page) => {
          setFocus('')
          store.load(page)
        }}
      />
    ) : null
  const title = 'Approve selected (' + s.checked.length + ')'
  return (
    <div className="space-y-8 font-field">
      <PageHeader
        title="Review Queue"
        description={count}
        action={
          <Button
            size="medium"
            disabled={!s.checked.length || disabled}
            onClick={() => store.approveReview()}
          >
            {title}
          </Button>
        }
      />
      {s.notice && (
        <p role="status" className="text-success">
          {s.notice}
        </p>
      )}
      {s.reviewError && (
        <p role="alert" className="text-error">
          {s.reviewError}
        </p>
      )}
      {message ? (
        <div className="rounded-card bg-surface p-8 text-muted" role="status">
          {message}{' '}
          {s.error && (
            <Button compact onClick={() => store.load()}>
              Retry
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-[minmax(260px,36%)_minmax(0,1fr)]">
          <section
            aria-label="Pending words"
            className="min-w-0 rounded-card border border-border bg-surface"
          >
            <div className="space-y-2 px-4 py-6 max-md:max-h-72 overflow-y-auto">
              {rows.map((d) => {
                const { word, filename, id } = info(d)
                const current = d === active
                return (
                  <div
                    key={id}
                    className={
                      'flex items-start gap-1 rounded-control px-1 py-2 ' +
                      (current ? 'bg-selected' : 'hover:bg-background')
                    }
                  >
                    <Checkbox
                      label={'Select ' + word}
                      hideLabel
                      disabled={disabled}
                      checked={s.checked.some((c) => info(c).id === id && c.version === d.version)}
                      onCheckedChange={(v) => store.toggleReview(d, v)}
                    />
                    <button
                      type="button"
                      disabled={disabled}
                      aria-current={current}
                      onClick={() => setFocus(id)}
                      className="min-w-0 flex-1 text-left py-2 break-words focus-visible:outline-focus"
                    >
                      <span
                        className={
                          'block font-button font-action text-[17px] ' +
                          (current ? 'text-primary' : 'text-ink')
                        }
                      >
                        {word}
                      </span>
                      <span className="block text-field text-muted mt-2 break-all">{filename}</span>
                    </button>
                  </div>
                )
              })}
            </div>
            {pagination}
          </section>
          <section
            aria-label="Review details"
            className="flex min-w-0 flex-col rounded-card border border-border bg-surface p-5 lg:p-10"
          >
            <Badge status="pending" />
            {failure ? (
              <div role="alert" className="my-6 text-error">
                {failure}
                <Button compact onClick={() => store.load()}>
                  Refresh
                </Button>
              </div>
            ) : ready ? (
              <div className="-mx-5 lg:-mx-8 mt-4 flex-1 overflow-auto">
                {!/^#\s/m.test(detail.text) && (
                  <h2 className="px-8 text-3xl font-action text-ink">{detail.name}</h2>
                )}
                <MarkdownPreview value={detail.text} />
              </div>
            ) : (
              <p role="status" className="my-6">
                Loading entry…
              </p>
            )}
            <div className="mt-auto flex justify-end gap-4 pt-6">
              <Button
                variant="outline"
                compact
                size="medium"
                className="sm:min-w-36"
                disabled={!ready || disabled}
                onClick={() => store.open(active, 'edit')}
              >
                Edit
              </Button>
              <Button
                compact
                size="medium"
                className="sm:min-w-42"
                disabled={!ready || disabled}
                onClick={() => store.approveReview(active)}
              >
                Approve
              </Button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
