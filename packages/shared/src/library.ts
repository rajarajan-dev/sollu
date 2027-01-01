export const reviewBadges = {
  approved: { label: 'Approved', surface: 'bg-positive', text: 'text-success' },
  pending: { label: 'Pending', surface: 'bg-caution', text: 'text-warning' },
  draft: { label: 'Draft', surface: 'bg-selected', text: 'text-primary' },
} as const

export type BadgeProps = { status: keyof typeof reviewBadges }
export type AvatarProps = { name: string; initials?: string }

export function avatarInitials({ name, initials }: AvatarProps) {
  const words = name.trim().split(/\s+/)
  const first = (word: string) => Array.from(word)[0] ?? ''
  const derived = first(words[0]) + (words.length > 1 ? first(words[words.length - 1]) : '')
  return Array.from((initials?.trim() || derived || '?').toUpperCase())
    .slice(0, 2)
    .join('')
}

export type CheckboxProps = {
  label: string
  hideLabel?: boolean
  checked: boolean | 'mixed'
  disabled?: boolean
  onCheckedChange: (checked: boolean) => void
}

export function checkboxBox(checked: CheckboxProps['checked'], disabled?: boolean) {
  const color = disabled
    ? checked
      ? 'border-disabled bg-disabled'
      : 'border-disabled bg-border'
    : checked
      ? 'border-primary bg-primary'
      : 'border-muted bg-surface'
  return 'flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[3px] border ' + color
}
