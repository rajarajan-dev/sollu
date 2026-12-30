import { useId, useState, type ComponentProps } from 'react'
import { fieldStyle, type FieldProps } from '@repo/shared'
import { Icon } from './Icon'

export type TextFieldProps = FieldProps & Omit<ComponentProps<'input'>, 'type' | 'className'>

export function TextField({
  label,
  helper,
  error,
  success,
  disabled,
  type = 'text',
  id,
  ...props
}: TextFieldProps) {
  const uid = useId()
  const fieldId = id ?? uid
  const [visible, setVisible] = useState(false)
  const [focused, setFocused] = useState(false)
  const style = fieldStyle({ label, helper, error, success, disabled }, focused)
  return (
    <div className="flex w-full flex-col gap-2">
      <label htmlFor={fieldId} className="font-button font-action text-field-label text-ink">
        {label}
      </label>
      <div
        className={style.container}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        <input
          {...props}
          id={fieldId}
          type={type === 'password' && visible ? 'text' : type}
          disabled={disabled}
          aria-invalid={error ? true : props['aria-invalid']}
          aria-describedby={
            [props['aria-describedby'], style.note && fieldId + '-note']
              .filter(Boolean)
              .join(' ') || undefined
          }
          className={
            style.input +
            ' h-full bg-transparent outline-none placeholder:text-current disabled:opacity-100'
          }
        />
        {type === 'password' && (
          <button
            type="button"
            disabled={disabled}
            aria-label={visible ? 'Hide password' : 'Show password'}
            className="mr-2 flex h-control-md w-control-md items-center justify-center rounded-control focus-visible:outline-focus"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setVisible(!visible)}
          >
            <Icon name={visible ? 'eye-off' : 'eye'} size="large" />
          </button>
        )}
      </div>
      {style.note && (
        <span id={fieldId + '-note'} aria-live="polite" className={style.noteClass}>
          {style.note}
        </span>
      )}
    </div>
  )
}
export function PasswordField(props: Omit<TextFieldProps, 'type'>) {
  return <TextField autoComplete="current-password" {...props} type="password" />
}
