import { useState } from 'react'
import { buttonStyle, type ButtonOptions, type PreviewState } from '@repo/shared'
import { Icon } from './Icon'
import type { ComponentPropsWithoutRef } from 'react'
type Props = ButtonOptions & Omit<ComponentPropsWithoutRef<'button'>, 'children'>

export function Button(props: Props) {
  return <ButtonView {...props} />
}

export function ButtonView({
  variant = 'primary',
  icon,
  label,
  compact = false,
  size = compact ? 'small' : 'medium',
  fullWidth,
  loading,
  disabled,
  children,
  previewState,
  type = 'button',
  className = '',
  ...props
}: Props & { previewState?: PreviewState }) {
  const [hover, setHover] = useState(false)
  const [pressed, setPressed] = useState(false)
  const [focus, setFocus] = useState(false)
  const blocked = !!(loading || disabled)
  const iconOnly = variant === 'icon-only'
  const state = loading
    ? 'loading'
    : disabled
      ? 'disabled'
      : (previewState ?? (pressed ? 'pressed' : focus ? 'focused' : hover ? 'hover' : 'default'))
  const styles = buttonStyle(variant, size, fullWidth, state, compact)
  return (
    <button
      {...props}
      type={type}
      aria-label={label ?? props['aria-label']}
      disabled={blocked}
      aria-busy={!!loading}
      onPointerEnter={(e) => {
        setHover(e.pointerType !== 'touch')
        props.onPointerEnter?.(e)
      }}
      onPointerLeave={(e) => {
        setHover(false)
        setPressed(false)
        props.onPointerLeave?.(e)
      }}
      onPointerDown={(e) => {
        setPressed(true)
        props.onPointerDown?.(e)
      }}
      onPointerUp={(e) => {
        setPressed(false)
        props.onPointerUp?.(e)
      }}
      onPointerCancel={(e) => {
        setPressed(false)
        props.onPointerCancel?.(e)
      }}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') setPressed(true)
        props.onKeyDown?.(e)
      }}
      onKeyUp={(e) => {
        setPressed(false)
        props.onKeyUp?.(e)
      }}
      onFocus={(e) => {
        setFocus(e.currentTarget.matches(':focus-visible'))
        props.onFocus?.(e)
      }}
      onBlur={(e) => {
        setFocus(false)
        setPressed(false)
        props.onBlur?.(e)
      }}
      className={`inline-flex ${compact && (variant === 'ghost' || variant === 'text-link') ? 'font-normal' : 'font-action'} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${styles.container} ${styles.text} ${loading ? 'cursor-progress' : disabled ? 'cursor-not-allowed' : 'cursor-pointer'} ${className}`}
    >
      {loading ? (
        <span className="motion-safe:animate-spin">
          <Icon name="loading" color="currentColor" />
        </span>
      ) : icon ? (
        <Icon name={icon} size={compact ? 'small' : 'medium'} color="currentColor" />
      ) : null}
      {!iconOnly && (loading ? 'Loading' : children)}
    </button>
  )
}
