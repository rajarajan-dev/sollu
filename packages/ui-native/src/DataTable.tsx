import type { ReactNode } from 'react'
import { View, Text } from 'react-native'
import { pageSelection, type TableProps } from '@repo/shared'
import { Checkbox } from './Checkbox'
import { Card } from './Card'

export type DataTableProps<T> = TableProps<T, ReactNode>
// The screen owns scrolling. Render one bounded page of cards.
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
  if (message)
    return (
      <Text
        accessibilityLiveRegion="polite"
        className={
          'py-12 text-center font-field text-field ' + (error ? 'text-error' : 'text-muted')
        }
      >
        {message}
      </Text>
    )
  return (
    <View accessibilityLabel={label} className="w-full gap-3">
      {selection && (
        <Checkbox
          label="Select all rows on this page"
          checked={checked}
          onCheckedChange={(v) => update(ids, v)}
        />
      )}
      {rows.map((row) => {
        const id = rowId(row),
          name = primary.value(row),
          active = selected.has(id)
        return (
          <Card key={id} padding="none">
            <View className={'rounded-card px-4 py-3 ' + (active ? 'bg-selected' : 'bg-surface')}>
              <View className="flex-row items-center">
                {selection && (
                  <Checkbox
                    label={'Select ' + name}
                    hideLabel
                    checked={active}
                    onCheckedChange={(v) => update([id], v)}
                  />
                )}
                <Text
                  accessibilityRole="header"
                  className="flex-1 font-button text-brand-name text-ink"
                >
                  {name}
                </Text>
              </View>
              {columns.map((c) => {
                const value = c.render(row)
                return (
                  <View
                    key={c.key}
                    className="min-h-[36px] flex-row items-center justify-between gap-3"
                  >
                    <Text className="font-field text-field text-muted">{c.label}</Text>
                    {typeof value === 'string' || typeof value === 'number' ? (
                      <Text className="shrink text-right font-field text-field text-ink">
                        {value}
                      </Text>
                    ) : (
                      value
                    )}
                  </View>
                )
              })}
              {actions && <View className="mt-2 border-t border-border pt-2">{actions(row)}</View>}
            </View>
          </Card>
        )
      })}
    </View>
  )
}
