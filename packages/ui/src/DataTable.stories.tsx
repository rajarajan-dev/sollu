import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Card } from './Card'
import { DataTable } from './DataTable'
import { Pagination } from './Pagination'
import { ActionMenu } from './ActionMenu'
import { Badge } from './Badge'
import { Button } from './Button'
import { pageInfo } from '@repo/shared'
import { vocabulary, type SampleWord } from '../../shared/src/vocabulary.fixture'

type DemoProps = { loading?: boolean; empty?: boolean; error?: string; preselected?: boolean }
function Example({ loading, empty, error, preselected }: DemoProps) {
  const [ids, setIds] = useState<string[]>(preselected ? ['meticulous', 'resilience'] : [])
  const [action, setAction] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setSize] = useState(8)
  const rows = empty ? [] : vocabulary
  const { start, end } = pageInfo({ page, pageSize, total: rows.length })
  function actions(row: SampleWord) {
    const report = (name: string) => setAction(name + ' · ' + row.word)
    return (
      <div className="flex flex-row items-center justify-end">
        <Button
          compact
          variant="ghost"
          aria-label={'Preview ' + row.word}
          onClick={() => report('Preview')}
        >
          Preview
        </Button>
        <Button
          compact
          variant="ghost"
          aria-label={'Edit ' + row.word}
          onClick={() => report('Edit')}
        >
          Edit
        </Button>
        <ActionMenu
          label={'More actions for ' + row.word}
          actions={[
            { label: 'Bookmark', value: 'Bookmark' },
            { label: 'Duplicate', value: 'Duplicate' },
          ]}
          onAction={report}
        />
      </div>
    )
  }
  return (
    <div className="w-[min(94vw,1120px)]">
      <Card padding="none">
        {!!(ids.length || action) && (
          <div className="flex flex-row flex-wrap items-center gap-3 px-4 py-2">
            <span className="font-field text-field text-muted">{ids.length} selected</span>
            <span className="font-field text-field text-primary">{action}</span>
          </div>
        )}
        <DataTable
          label="Vocabulary Library"
          rows={rows.slice(start, end)}
          rowId={(row) => row.id}
          primary={{ label: 'Word', value: (row) => row.word }}
          columns={[
            { key: 'filename', label: 'Filename', render: (row) => row.filename },
            {
              key: 'status',
              label: 'Review status',
              render: (row) => <Badge status={row.status} />,
            },
            { key: 'date', label: 'Modified', render: (row) => row.modified },
          ]}
          selection={{ ids, onChange: setIds }}
          actions={actions}
          loading={loading}
          error={error}
          emptyMessage="No vocabulary found"
        />
        {!loading && !error && !empty && (
          <Pagination
            total={rows.length}
            page={page}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setSize(size)
              setPage(1)
            }}
          />
        )}
      </Card>
    </div>
  )
}
const meta: Meta<typeof Example> = { title: 'Data Display/Data Table', component: Example }
export default meta
type Story = StoryObj<typeof Example>
export const VocabularyLibrary: Story = {}
export const SelectedRows: Story = { args: { preselected: true } }
export const Loading: Story = { args: { loading: true } }
export const Empty: Story = { args: { empty: true } }
export const ErrorState: Story = { args: { error: 'Unable to load vocabulary.' } }
