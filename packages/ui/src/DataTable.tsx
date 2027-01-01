import type { ReactNode } from 'react'
import { pageSelection, type TableProps } from '@repo/shared'
import { Checkbox } from './Checkbox'

export type DataTableProps<T> = TableProps<T, ReactNode>
export function DataTable<T>({
  label,
  rows,
  rowId,
  primary,
  columns,
  selection,
  actions,
  loading,
  error,
  emptyMessage = 'No results found',
}: DataTableProps<T>) {
  const ids = rows.map(rowId)
  const { checked, selected, update } = pageSelection(ids, selection)
  const message = loading ? 'Loading…' : error || (!rows.length ? emptyMessage : null)
  return (
    <div className="w-full overflow-x-auto">
      <table
        aria-label={label}
        aria-busy={loading}
        className="w-full border-collapse text-left font-field text-field text-muted"
      >
        <thead className="bg-background font-button text-field-label">
          <tr>
            {selection && (
              <th scope="col" className="w-control-md pl-2 font-action">
                <Checkbox
                  label="Select all rows on this page"
                  hideLabel
                  disabled={!!message}
                  checked={checked}
                  onCheckedChange={(v) => update(ids, v)}
                />
              </th>
            )}
            {[primary.label, ...columns.map((c) => c.label), ...(actions ? ['Actions'] : [])].map(
              (title, i) => (
                <th key={i} scope="col" className="h-[48px] whitespace-nowrap px-4 font-action">
                  {title}
                </th>
              )
            )}
          </tr>
        </thead>
        <tbody>
          {message ? (
            <tr>
              <td
                colSpan={1 + columns.length + Number(!!actions) + Number(!!selection)}
                className="px-4 py-12 text-center"
              >
                <span role={error ? 'alert' : 'status'} className={error ? 'text-error' : ''}>
                  {message}
                </span>
              </td>
            </tr>
          ) : (
            rows.map((row) => {
              const id = rowId(row),
                name = primary.value(row),
                active = selected.has(id)
              return (
                <tr
                  key={id}
                  className={
                    'h-[60px] border-b border-border ' +
                    (active ? 'bg-selected' : 'bg-surface hover:bg-background')
                  }
                >
                  {selection && (
                    <td className="pl-2">
                      <Checkbox
                        label={'Select ' + name}
                        hideLabel
                        checked={active}
                        onCheckedChange={(v) => update([id], v)}
                      />
                    </td>
                  )}
                  <th
                    scope="row"
                    className="min-w-40 px-4 py-2 font-button text-base font-action text-ink [overflow-wrap:anywhere]"
                  >
                    {name}
                  </th>
                  {columns.map((c) => (
                    <td key={c.key} className="min-w-36 px-4 py-2 [overflow-wrap:anywhere]">
                      {c.render(row)}
                    </td>
                  ))}
                  {actions && <td className="px-2">{actions(row)}</td>}
                </tr>
              )
            })
          )}
        </tbody>
      </table>
    </div>
  )
}
