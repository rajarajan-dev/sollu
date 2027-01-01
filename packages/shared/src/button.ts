import type { IconName } from './index'

export const variants = [
  'primary',
  'secondary',
  'outline',
  'ghost',
  'destructive',
  'icon-only',
  'text-link',
] as const
export const buttonSizes = ['small', 'medium', 'large'] as const
export const buttonStates = [
  'default',
  'hover',
  'pressed',
  'focused',
  'disabled',
  'loading',
] as const
export type Variant = (typeof variants)[number]
export type PreviewState = (typeof buttonStates)[number]
export type ButtonOptions = {
  size?: (typeof buttonSizes)[number]
  /** Fit the action to its contents, for example in table rows. */
  compact?: boolean
  fullWidth?: boolean
  loading?: boolean
} & (
  | { variant: 'icon-only'; icon: IconName; label: string; children?: never }
  | { variant?: Exclude<Variant, 'icon-only'>; icon?: IconName; label?: never; children: string }
)

const height = { small: 'min-h-control-sm', medium: 'min-h-control-md', large: 'min-h-control-lg' }
const width = { small: 'min-w-action-sm', medium: 'min-w-action-md', large: 'min-w-action-lg' }
const square = { small: 'w-control-sm', medium: 'w-control-md', large: 'w-control-lg' }
const fills = {
  primary: 'bg-primary',
  secondary: 'bg-selected',
  outline: 'bg-surface',
  ghost: 'bg-transparent',
  destructive: 'bg-error',
  'icon-only': 'bg-surface',
  'text-link': 'bg-surface',
}

export function buttonStyle(
  variant: Variant = 'primary',
  size: (typeof buttonSizes)[number] = 'medium',
  fullWidth = false,
  state: PreviewState = 'default',
  compact = false
) {
  const iconOnly = variant === 'icon-only'
  const primary = variant === 'primary'
  const danger = variant === 'destructive'
  const loading = state === 'loading'
  const disabled = state === 'disabled'
  const pressed = state === 'pressed'
  const hover = state === 'hover'
  const focused = state === 'focused'
  const fill = disabled
    ? 'bg-disabled'
    : danger
      ? fills.destructive
      : pressed
        ? primary
          ? 'bg-pressed'
          : 'bg-disabled'
        : hover
          ? primary
            ? 'bg-hover'
            : 'bg-selected'
          : variant === 'ghost' && (loading || focused)
            ? 'bg-surface'
            : fills[variant]
  const edge = focused
    ? 'border-2 border-focus'
    : danger && pressed
      ? 'border-[3px] border-ink'
      : danger && hover
        ? 'border-2 border-negative'
        : variant === 'outline' && !disabled
          ? 'border border-border'
          : 'border-0'
  const color: 'muted' | 'surface' | 'pressed' | 'primary' = disabled
    ? 'muted'
    : primary || danger
      ? 'surface'
      : pressed && !iconOnly
        ? 'pressed'
        : 'primary'
  const text = {
    muted: 'text-muted',
    surface: 'text-surface',
    primary: 'text-primary',
    pressed: 'text-pressed',
  }[color]
  const layout = iconOnly
    ? square[size]
    : fullWidth
      ? 'w-full px-button-pad'
      : compact
        ? 'min-w-control-md px-2'
        : width[size] + ' px-button-pad'
  const compactText = compact && (variant === 'ghost' || variant === 'text-link')
  return {
    container: [
      height[size],
      layout,
      fill,
      edge,
      'flex-row items-center justify-center gap-button-gap rounded-control',
    ].join(' '),
    text: [
      text,
      compactText
        ? 'font-field text-field tracking-normal'
        : compact
          ? 'font-button text-field-label tracking-normal'
          : 'font-button text-button tracking-normal',
      variant === 'text-link' && !loading ? 'underline' : '',
    ].join(' '),
    color,
  }
}
