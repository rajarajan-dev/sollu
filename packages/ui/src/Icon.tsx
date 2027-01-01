import {
  Search,
  Bookmark,
  Plus,
  ChevronRight,
  ChevronLeft,
  Check,
  X,
  ChevronDown,
  Volume2,
  Upload,
  LoaderCircle,
  Menu,
  Maximize,
  BookOpen,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Ellipsis,
} from 'lucide-react'
import type { IconProps, IconName } from '@repo/shared'
import colors from '@repo/shared/design/colors.json'
import sizes from '@repo/shared/design/sizing.json'

const icons = {
  search: Search,
  bookmark: Bookmark,
  plus: Plus,
  next: ChevronRight,
  back: ChevronLeft,
  check: Check,
  close: X,
  down: ChevronDown,
  sound: Volume2,
  upload: Upload,
  loading: LoaderCircle,
  menu: Menu,
  expand: Maximize,
  book: BookOpen,
  eye: Eye,
  'eye-off': EyeOff,
  'arrow-up': ArrowUp,
  'arrow-down': ArrowDown,
  ellipsis: Ellipsis,
} satisfies Record<IconName, typeof Search>

export function Icon({ name, size = 'medium', color = colors.muted, label }: IconProps) {
  const Glyph = icons[name]
  return (
    <Glyph
      size={sizes.icon[size]}
      color={color}
      strokeWidth={1.75}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={!label}
      focusable="false"
    />
  )
}
