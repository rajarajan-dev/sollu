import { useState } from 'react'

import { info, partOptions, statuses, type LibraryProps } from '@repo/shared/catalog'
import { Card } from './Card'
import { DataTable } from './DataTable'
import { Pagination } from './Pagination'
import { Select } from './Select'
import { ActionMenu } from './ActionMenu'
import { Badge } from './Badge'
import { SortControl } from './SortControl'
import { Button } from './Button'
import { AlphabetFilter } from './AlphabetFilter'
import { SearchField } from './SearchField'

export function VocabularyLibrary({
  rows,
  query,
  filters: f,
  total,
  page,
  review,
  demo,
  loading,
  error,
  busy,
  onChange,
  onSearch,
  onPage,
  open,
}: LibraryProps) {
  const [ids, setIds] = useState<string[]>([])
  const title = review ? 'Review Queue' : 'Vocabulary Library'
  return (
    <Card padding="none">
      <div className="space-y-3 p-4 lg:p-6">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="w-full sm:w-80">
            <SearchField
              label="Search word or content"
              value={query}
              onChange={onSearch}
              onSearch={() => onPage(1)}
            />
          </div>
          <div className="flex flex-wrap gap-4">
            <div className="w-44">
              <Select
                label="Part of speech"
                variant="filter"
                value={f.part}
                options={partOptions}
                onChange={(part) => onChange({ part })}
              />
            </div>
            {!review && (
              <div className="w-40">
                <Select
                  variant="filter"
                  label="Review status"
                  value={f.status}
                  options={demo ? [...statuses, { label: 'Draft', value: 'draft' }] : statuses}
                  onChange={(status) => onChange({ status })}
                />
              </div>
            )}
          </div>
          <div className="sm:ml-auto">
            <SortControl
              label="Modified"
              direction={f.direction}
              onChange={(direction) => onChange({ direction })}
            />
          </div>
        </div>
        <AlphabetFilter value={f.letter} onChange={(letter) => onChange({ letter })} />
        {!!ids.length && (
          <Button compact variant="ghost" onClick={() => setIds([])}>
            {'Clear selection (' + ids.length + ')'}
          </Button>
        )}
      </div>
      <DataTable
        label={title}
        rows={rows}
        rowId={(d) => info(d).id}
        primary={{ label: 'Word', value: (d) => info(d).word }}
        columns={[
          { key: 'file', label: 'Filename', render: (d) => info(d).filename },
          {
            key: 'status',
            label: 'Review status',
            render: (d) => <Badge status={d.status ?? (review ? 'pending' : 'approved')} />,
          },
          { key: 'date', label: 'Modified', render: (d) => info(d).modified },
        ]}
        selection={{ ids, onChange: setIds }}
        loading={loading}
        error={error}
        emptyMessage="No matching entries"
        actions={(d) => (
          <div className="flex flex-row items-center">
            <Button
              compact
              variant="ghost"
              disabled={busy}
              aria-label={'Preview ' + info(d).word}
              onClick={() => open(d, 'preview')}
            >
              Preview
            </Button>
            <Button
              compact
              variant="ghost"
              disabled={busy}
              aria-label={'Edit ' + info(d).word}
              onClick={() => open(d, 'edit')}
            >
              Edit
            </Button>
            <ActionMenu
              disabled={busy}
              label={'More actions for ' + info(d).word}
              actions={[{ label: 'View Markdown source', value: 'source' }]}
              onAction={() => open(d, 'source')}
            />
          </div>
        )}
      />
      {error ? (
        <Button compact onClick={() => onPage(page)}>
          Retry
        </Button>
      ) : (
        <Pagination
          disabled={loading || busy}
          page={page}
          total={total}
          pageSize={f.pageSize}
          onPageChange={onPage}
          onPageSizeChange={(pageSize) => onChange({ pageSize })}
        />
      )}
    </Card>
  )
}
