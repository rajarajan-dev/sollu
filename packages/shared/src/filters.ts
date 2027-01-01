export type SearchFieldProps = {
  scope?: 'workspace' | 'library'
  placeholder?: string
  label?: string
  value: string
  onChange: (query: string) => void
  onSearch?: (query: string) => void
  disabled?: boolean
}

export const searchHints = {
  workspace: 'Search all words and Markdown…',
  library: 'Search word or content…',
}

export type Choice = { value: string; label: string; disabled?: boolean }
export type SelectProps = {
  label: string
  options: readonly Choice[]
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  error?: string
  success?: string
  variant?: 'field' | 'filter'
}
export type ActionMenuProps = {
  label: string
  actions: readonly (Choice & { destructive?: boolean })[]
  onAction: (value: string) => void
  disabled?: boolean
}
export type SortControlProps = {
  label: string
  direction: 'asc' | 'desc'
  onChange: (next: 'asc' | 'desc') => void
  disabled?: boolean
}
export function sortAction({ label, direction }: SortControlProps) {
  const ascending = direction === 'asc'
  return {
    next: ascending ? ('desc' as const) : ('asc' as const),
    icon: ascending ? ('arrow-up' as const) : ('arrow-down' as const),
    description:
      label +
      ', sorted ' +
      (ascending ? 'ascending' : 'descending') +
      '. Sort ' +
      (ascending ? 'descending' : 'ascending'),
  }
}
export const alphabet = ['All', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
export type AlphabetFilterProps = {
  value: string
  onChange: (letter: string) => void
  disabled?: boolean
}
export function selectStyle({ variant, disabled, error, success }: SelectProps) {
  const filter = variant === 'filter'
  const tone = disabled ? 'muted' : error ? 'error' : success ? 'success' : 'ink'
  return {
    box:
      (filter ? 'h-control-md bg-background ' : 'h-control-lg bg-surface ') +
      'rounded-control border ' +
      (error
        ? 'border-error'
        : success
          ? 'border-success'
          : filter
            ? 'border-transparent'
            : 'border-border'),
    text:
      (filter ? 'font-button text-field-label ' : 'font-field text-field ') +
      { ink: 'text-ink', muted: 'text-muted', success: 'text-success', error: 'text-error' }[tone],
  }
}
