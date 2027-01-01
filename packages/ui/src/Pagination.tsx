import { pageInfo, type PaginationProps } from '@repo/shared'
import { PageSizeSelector } from './PageSizeSelector'
import { Icon } from './Icon'
const button =
  'inline-flex min-h-control-md min-w-9 items-center justify-center rounded-control px-2 font-button text-field-label font-action text-primary hover:bg-selected focus-visible:outline-focus disabled:opacity-40 aria-[current=page]:bg-primary aria-[current=page]:text-surface'
export function Pagination(props: PaginationProps) {
  const { current, count, range, pages } = pageInfo(props)
  const { pageSize, onPageChange, onPageSizeChange, sizes, disabled } = props
  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
    >
      <div className="flex flex-wrap items-center gap-3">
        <span aria-live="polite" className="font-field text-field text-muted">
          {range}
        </span>
        {onPageSizeChange && (
          <PageSizeSelector
            sizes={sizes}
            value={pageSize}
            disabled={disabled}
            onChange={onPageSizeChange}
          />
        )}
      </div>
      <div className="flex flex-wrap items-center">
        <button
          type="button"
          className={button}
          aria-label="Previous page"
          disabled={disabled || current === 1}
          onClick={() => onPageChange(current - 1)}
        >
          <Icon name="back" size="small" color="currentColor" />
        </button>
        {pages.map((n, i) =>
          n === 'gap' ? (
            <span key={'gap' + i} aria-hidden="true" className="px-2 text-muted">
              …
            </span>
          ) : (
            <button
              type="button"
              key={n}
              disabled={disabled}
              aria-label={'Page ' + n}
              aria-current={current === n ? 'page' : undefined}
              className={button}
              onClick={() => onPageChange(n)}
            >
              {n.toLocaleString('en-US')}
            </button>
          )
        )}
        <button
          type="button"
          className={button}
          aria-label="Next page"
          disabled={disabled || current === count}
          onClick={() => onPageChange(current + 1)}
        >
          <Icon name="next" size="small" color="currentColor" />
        </button>
      </div>
    </nav>
  )
}
