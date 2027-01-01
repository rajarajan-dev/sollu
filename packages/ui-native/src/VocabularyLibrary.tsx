import { useState } from 'react'
import { View } from 'react-native'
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
      <View className="p-3 gap-3">
        <View className="gap-3">
          <View className="w-full">
            <SearchField
              label="Search word or content"
              value={query}
              onChange={onSearch}
              onSearch={() => onPage(1)}
            />
          </View>
          <View className="flex-row gap-2">
            <View className="flex-1">
              <Select
                label="Part of speech"
                variant="filter"
                value={f.part}
                options={partOptions}
                onChange={(part) => onChange({ part })}
              />
            </View>
            {!review && (
              <View className="flex-1">
                <Select
                  variant="filter"
                  label="Review status"
                  value={f.status}
                  options={demo ? [...statuses, { label: 'Draft', value: 'draft' }] : statuses}
                  onChange={(status) => onChange({ status })}
                />
              </View>
            )}
          </View>
          <View className="self-end">
            <SortControl
              label="Modified"
              direction={f.direction}
              onChange={(direction) => onChange({ direction })}
            />
          </View>
        </View>
        <AlphabetFilter value={f.letter} onChange={(letter) => onChange({ letter })} />
        {!!ids.length && (
          <Button compact variant="ghost" onPress={() => setIds([])}>
            {'Clear selection (' + ids.length + ')'}
          </Button>
        )}
      </View>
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
          <View className="flex flex-row items-center">
            <Button
              compact
              variant="ghost"
              disabled={busy}
              accessibilityLabel={'Preview ' + info(d).word}
              onPress={() => open(d, 'preview')}
            >
              Preview
            </Button>
            <Button
              compact
              variant="ghost"
              disabled={busy}
              accessibilityLabel={'Edit ' + info(d).word}
              onPress={() => open(d, 'edit')}
            >
              Edit
            </Button>
            <ActionMenu
              disabled={busy}
              label={'More actions for ' + info(d).word}
              actions={[{ label: 'View Markdown source', value: 'source' }]}
              onAction={() => open(d, 'source')}
            />
          </View>
        )}
      />
      {error ? (
        <Button compact onPress={() => onPage(page)}>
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
