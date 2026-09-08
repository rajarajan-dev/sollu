import { Menu, X } from 'lucide-react'

interface HeaderMenuButtonProps {
  isOpen: boolean
  onToggle: () => void
}

export function HeaderMenuButton({ isOpen, onToggle }: HeaderMenuButtonProps) {
  const label = isOpen ? 'Close navigation menu' : 'Open navigation menu'

  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={isOpen}
      title={label}
      className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
      onClick={onToggle}
    >
      {isOpen ? <X size={21} /> : <Menu size={21} />}
    </button>
  )
}
