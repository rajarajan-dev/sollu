import { useId } from 'react'
import { selectStyle, type SelectProps } from '@repo/shared'
import { Icon } from './Icon'

export function Select(props: SelectProps) {
  const { label, options, value, onChange, disabled, error, success, variant } = props
  const id = useId()
  const style = selectStyle(props)
  return (
    <div className="w-full">
      <div className="relative">
        <select
          aria-label={label}
          disabled={disabled}
          aria-invalid={!!error}
          aria-describedby={error || success ? id : undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={
            style.box +
            ' ' +
            style.text +
            ' w-full cursor-pointer appearance-none truncate pl-4 pr-10 focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:bg-border ' +
            (variant === 'filter' ? 'font-action' : '')
          }
        >
          {!options.some((o) => o.value === value) && (
            <option value={value} disabled>
              {label}
            </option>
          )}
          {options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
          <Icon name="down" size={variant === 'filter' ? 'small' : 'medium'} />
        </span>
      </div>
      {(error || success) && (
        <p
          id={id}
          aria-live="polite"
          className={'mt-2 font-field text-field ' + (error ? 'text-error' : 'text-success')}
        >
          {error || success}
        </p>
      )}
    </div>
  )
}
