import type { ComponentPropsWithoutRef, CSSProperties } from 'react'
import colors from '@repo/shared/design/colors.json'
import sizes from '@repo/shared/design/sizing.json'
import typeScale from '@repo/shared/design/typography.json'
import './Button.css'

type Props = ComponentPropsWithoutRef<'button'> & { loading?: boolean }
const font = typeScale.english.button
const tokens = {
  '--primary': colors.primary,
  '--hover': colors.hover,
  '--pressed': colors.pressed,
  '--focus': colors.focus,
  '--disabled': colors.disabled,
  '--muted': colors.muted,
  '--surface': colors.surface,
  '--button-height': sizes.height.medium + 'px',
  '--button-font':
    font.fontWeight +
    ' ' +
    font.desktop.fontSize +
    'px/' +
    font.desktop.lineHeight +
    'px ' +
    font.fontFamily +
    ', sans-serif',
} as CSSProperties

export function Button({
  loading,
  disabled,
  type = 'button',
  children,
  className = '',
  style,
  ...props
}: Props) {
  return (
    <button
      {...props}
      type={type}
      className={'sollu-primary ' + className}
      style={{ ...tokens, ...style }}
      disabled={disabled || loading}
      aria-busy={!!loading}
    >
      {loading ? (
        <>
          <span aria-hidden="true" />
          Loading
        </>
      ) : (
        children
      )}
    </button>
  )
}
