import { useState, useEffect, useSyncExternalStore } from 'react'
import { metrics, dashboardDate, elapsed, type VocabularyClient } from '@repo/shared/vocabulary'
import { PageHeader } from './AdminLayout'
import { Button } from './Button'
import { Badge } from './Badge'
export function Dashboard({ store }: { store: VocabularyClient }) {
  const { loading, error } = useSyncExternalStore(store.subscribe, store.snapshot)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(timer)
  }, [])
  const data = store.dashboardData()
  const date = data ? dashboardDate(data.lastSyncedAt) : undefined
  const lists = [
    ['added', 'Recently added'],
    ['modified', 'Recently modified'],
  ] as const
  return (
    <div className="space-y-8 font-field text-ink">
      <PageHeader
        title="Dashboard"
        description={date}
        action={
          <div className="flex flex-wrap gap-4">
            <Button
              compact
              size="medium"
              className="sm:min-w-36 !text-ink !border-transparent"
              variant="outline"
              onClick={() => store.dispatch({ go: 'import' })}
            >
              Import files
            </Button>
            <Button
              compact
              size="medium"
              className="sm:min-w-48"
              onClick={() => store.dispatch({ go: 'add' })}
            >
              + Add vocabulary
            </Button>
          </div>
        }
      />
      {error ? (
        <div role="alert" className="flex items-center gap-4 text-error">
          {error}
          <Button compact onClick={() => store.load()}>
            Retry
          </Button>
        </div>
      ) : loading || !data ? (
        <p role="status">Loading dashboard…</p>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {metrics.map(([key, label]) => (
              <div
                key={key}
                className="min-w-0 rounded-card border border-border bg-surface p-4 xl:p-6 xl:min-h-[152px]"
              >
                <dt className="text-muted">{label}</dt>
                <dd
                  className={
                    'mt-6 break-words font-button text-2xl xl:text-4xl ' +
                    (key === 'total' ? 'text-primary' : 'text-ink')
                  }
                >
                  {data[key].toLocaleString('en-US')}
                </dd>
              </div>
            ))}
          </dl>
          <div className="grid gap-4 xl:grid-cols-2">
            {lists.map(([key, title]) => (
              <section
                key={key}
                className="min-w-0 rounded-card border border-border bg-surface p-5 sm:px-6 sm:py-8"
              >
                <h2 className="mb-5 font-button text-[22px]">{title}</h2>
                {!data[key].length && (
                  <p className="text-muted">
                    {key === 'added' ? 'No vocabulary added yet.' : 'No changes yet.'}
                  </p>
                )}
                <ul>
                  {data[key].map((row) => (
                    <li key={row.id} className="flex min-h-[76px] items-center gap-3 py-2">
                      <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                        <span className="min-w-0 flex-1 break-words font-button text-[17px]">
                          {row.word}
                        </span>
                        <time
                          dateTime={row.at}
                          title={new Date(row.at).toLocaleString()}
                          className="text-sm text-muted sm:w-[42%]"
                        >
                          {elapsed(row.at, now)}
                        </time>
                      </div>
                      <div>
                        <Badge status={row.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
