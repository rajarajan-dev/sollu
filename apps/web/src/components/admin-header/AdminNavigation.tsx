import {
  ClipboardCheck,
  LayoutDashboard,
  Settings,
  Sparkles,
  Users,
  type LucideIcon,
} from 'lucide-react'

interface AdminNavigationProps {
  isOpen: boolean
  onClose: () => void
}

const navigationItems: Array<{ label: string; icon: LucideIcon; href: string }> = [
  { label: 'Dashboard', icon: LayoutDashboard, href: '#dashboard' },
  { label: 'Generate Content', icon: Sparkles, href: '#generate-content' },
  { label: 'Review Queue', icon: ClipboardCheck, href: '#review-queue' },
  { label: 'Users', icon: Users, href: '#users' },
  { label: 'Settings', icon: Settings, href: '#settings' },
]

export function AdminNavigation({ isOpen, onClose }: AdminNavigationProps) {
  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 overflow-y-auto border-r border-slate-200 bg-white pt-20 shadow-xl transition-transform duration-200 lg:w-64 lg:translate-x-0 lg:pt-20 lg:shadow-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <nav className="space-y-1 px-3" aria-label="Main navigation">
          {navigationItems.map(({ label, icon: Icon, href }) => (
            <a
              key={label}
              href={href}
              onClick={onClose}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                label === 'Dashboard'
                  ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon size={18} />
              {label}
            </a>
          ))}
        </nav>
      </aside>
    </>
  )
}
