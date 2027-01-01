import { sortAction, type SortControlProps } from '@repo/shared'
import { Icon } from './Icon'
export function SortControl(props: SortControlProps) {
  const { icon, next, description } = sortAction(props)
  return (
    <button
      type="button"
      aria-label={description}
      disabled={props.disabled}
      onClick={() => props.onChange(next)}
      className="inline-flex min-h-control-md items-center justify-center gap-1 rounded-control bg-background px-5 font-button font-action text-field-label text-ink hover:bg-selected focus-visible:outline-focus disabled:opacity-50"
    >
      {props.label}
      <Icon name={icon} size="small" color="currentColor" />
    </button>
  )
}
