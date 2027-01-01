import { useLayoutEffect, useRef } from 'react'
import { checkboxBox, type CheckboxProps } from '@repo/shared'
import colors from '@repo/shared/design/colors.json'
import { Icon } from './Icon'

export function Checkbox({ checked, disabled, label, hideLabel, onCheckedChange }: CheckboxProps) {
  const input = useRef<HTMLInputElement>(null)
  useLayoutEffect(() => {
    if (input.current) input.current.indeterminate = checked === 'mixed'
  }, [checked])
  return (
    <label
      className={
        'relative inline-flex min-h-control-md min-w-control-md items-center gap-2 ' +
        (hideLabel ? 'justify-center ' : '') +
        (disabled ? 'cursor-not-allowed text-muted' : 'cursor-pointer text-ink')
      }
    >
      <input
        ref={input}
        type="checkbox"
        className="peer absolute inset-0 h-full w-full cursor-[inherit] opacity-0"
        checked={checked === true}
        disabled={disabled}
        onChange={(event) => {
          if (checked === 'mixed') event.currentTarget.indeterminate = true
          onCheckedChange(checked !== true)
        }}
      />
      <span
        aria-hidden="true"
        className={
          checkboxBox(checked, disabled) +
          ' pointer-events-none peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus'
        }
      >
        {checked === 'mixed' ? (
          <span className="h-[2px] w-[10px] bg-surface" />
        ) : (
          checked && <Icon name="check" size="small" color={colors.surface} />
        )}
      </span>
      <span className={hideLabel ? 'sr-only' : 'font-field text-field'}>{label}</span>
    </label>
  )
}
