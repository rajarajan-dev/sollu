import { useState } from 'react'
import { AdminNavigation } from './AdminNavigation'
import { AdminProfileButton } from './AdminProfileButton'
import { HeaderBrand } from './HeaderBrand'
import { HeaderMenuButton } from './HeaderMenuButton'
import { NotificationButton } from './NotificationButton'

export function AdminHeader() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  return (
    <>
      <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 shadow-sm sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="lg:hidden">
            <HeaderMenuButton
              isOpen={isMenuOpen}
              onToggle={() => setIsMenuOpen((menuOpen) => !menuOpen)}
            />
          </div>
          <HeaderBrand />
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <NotificationButton />
          <AdminProfileButton />
        </div>
      </header>
      <AdminNavigation isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
    </>
  )
}
