export type PageSizeSelectorProps = {
  value: number
  sizes?: readonly number[]
  onChange: (size: number) => void
  disabled?: boolean
}
export function pageSizeOptions({ value, sizes = [8, 16, 32] }: PageSizeSelectorProps) {
  return [...new Set([...sizes, value])]
    .filter((n) => Number.isSafeInteger(n) && n > 0)
    .sort((a, b) => a - b)
    .map((n) => ({ value: String(n), label: n + ' per page' }))
}

export type PaginationProps = {
  /** Page numbers start at one. */
  page: number
  total: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange?: (size: number) => void
  sizes?: readonly number[]
  disabled?: boolean
}

export function pageInfo({
  page,
  total,
  pageSize,
}: Pick<PaginationProps, 'page' | 'total' | 'pageSize'>) {
  if (
    !Number.isSafeInteger(pageSize) ||
    pageSize < 1 ||
    !Number.isSafeInteger(total) ||
    total < 0 ||
    !Number.isSafeInteger(page)
  )
    throw new RangeError('Expected integer page, positive page size and nonnegative total')
  const count = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(count, Math.max(1, page))
  const start = (current - 1) * pageSize
  const end = Math.min(start + pageSize, total)
  const format = (n: number) => n.toLocaleString('en-US')
  const range = total ? format(start + 1) + '–' + format(end) + ' of ' + format(total) : '0 of 0'
  const pages: (number | 'gap')[] = []
  const first = Math.max(2, Math.min(current - 1, count - 3))
  const last = Math.min(count - 1, first + 2)
  pages.push(1)
  if (first > 2) pages.push('gap')
  for (let n = first; n <= last; n++) pages.push(n)
  if (last < count - 1) pages.push('gap')
  if (count > 1) pages.push(count)
  return { current, count, start, end, range, pages }
}

export type RowSelection = {
  ids: readonly string[]
  onChange: (ids: string[]) => void
}

export function pageSelection(ids: readonly string[], selection?: RowSelection) {
  const selected = new Set(selection?.ids)
  const all = ids.length > 0 && ids.every((id) => selected.has(id))
  const checked = all ? true : ids.some((id) => selected.has(id)) ? ('mixed' as const) : false
  function update(keys: readonly string[], enabled: boolean) {
    const next = new Set(selected)
    for (const key of keys)
      if (enabled) next.add(key)
      else next.delete(key)
    selection?.onChange([...next])
  }
  return { checked, selected, update }
}

export type TableProps<T, Node> = {
  label: string
  /** Only the visible page of rows. IDs must be unique across pages. */
  rows: readonly T[]
  rowId: (row: T) => string
  primary: { label: string; value: (row: T) => string }
  columns: readonly { key: string; label: string; render: (row: T) => Node }[]
  actions?: (row: T) => Node
  selection?: RowSelection
  loading?: boolean
  emptyMessage?: string
  error?: string
}
