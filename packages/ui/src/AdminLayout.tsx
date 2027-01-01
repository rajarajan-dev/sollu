import { useRef, useState, type ReactNode } from 'react'
import type {
  AdminLayoutProps,
  NavigationProps,
  WorkspaceHeaderProps,
  PageHeaderProps,
} from '@repo/shared'
import { BrandLockup } from './BrandLockup'
import { SearchField } from './SearchField'
import { Avatar } from './Avatar'
import { Button } from './Button'
import { Icon } from './Icon'

export function WorkspaceHeader({ workspace, user, search, onOpenMenu }: WorkspaceHeaderProps) {
  return (
    <header className="flex flex-wrap items-center gap-4 bg-surface px-4 py-4 lg:flex-nowrap lg:gap-10 lg:pl-0 lg:pr-10">
      <div className="flex items-center gap-2 lg:w-[240px] lg:shrink-0 lg:pl-5">
        {onOpenMenu && (
          <div className="lg:hidden">
            <Button variant="icon-only" icon="menu" label="Open navigation" onClick={onOpenMenu} />
          </div>
        )}
        <BrandLockup />
      </div>
      {search && (
        <div className="order-last w-full min-w-0 lg:order-none lg:max-w-[620px]">
          <SearchField {...search} scope="workspace" />
        </div>
      )}
      <div className="ml-auto flex shrink-0 items-center gap-6">
        <span className="hidden font-field text-ink sm:block">{workspace}</span>
        <Avatar {...user} />
      </div>
    </header>
  )
}

export function NavigationItem({
  label,
  active,
  disabled,
  onSelect,
}: {
  label: string
  active: boolean
  disabled?: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-current={active ? 'page' : undefined}
      onClick={onSelect}
      className={
        'min-h-[48px] w-full rounded-control px-5 py-2 text-left hover:bg-selected focus-visible:outline-focus disabled:opacity-50 ' +
        (active ? 'bg-selected text-primary font-button font-action' : 'text-muted font-field')
      }
    >
      {label}
    </button>
  )
}

export function Sidebar({
  items,
  activeId,
  onNavigate,
  onCollapse,
}: NavigationProps & { onCollapse?: () => void }) {
  return (
    <nav
      aria-label="Workspace"
      className="flex h-full flex-col gap-2 overflow-y-auto bg-surface px-3 py-6"
    >
      <h2 className="px-4 text-xs font-button font-action uppercase text-muted">Workspace</h2>
      {items.map((item) => (
        <NavigationItem
          key={item.id}
          label={item.label}
          disabled={item.disabled}
          active={activeId === item.id}
          onSelect={() => onNavigate(item.id)}
        />
      ))}
      {onCollapse && (
        <button
          type="button"
          className="mt-auto flex min-h-control-md items-center gap-3 rounded-control px-3 text-muted hover:bg-selected focus-visible:outline-focus"
          onClick={onCollapse}
        >
          <Icon name="back" size="small" />
          Collapse sidebar
        </button>
      )}
    </nav>
  )
}

export function PageHeader({ title, description, action }: PageHeaderProps<ReactNode>) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0 break-words">
        <h1 className="font-button font-action text-2xl text-ink sm:text-3xl">{title}</h1>
        {description && <p className="mt-2 font-field text-muted">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function AdminLayout({
  workspace,
  user,
  search,
  children,
  ...navigation
}: AdminLayoutProps<ReactNode>) {
  const [collapsed, setCollapsed] = useState(false)
  const drawer = useRef<HTMLDialogElement>(null)
  return (
    <div className="flex h-dvh flex-col bg-background">
      <WorkspaceHeader
        workspace={workspace}
        user={user}
        search={search}
        onOpenMenu={() => drawer.current?.showModal()}
      />
      <div className="flex min-h-0 flex-1">
        <aside
          className={'hidden shrink-0 bg-surface lg:block ' + (collapsed ? 'p-2' : 'w-[240px]')}
        >
          {collapsed ? (
            <Button
              variant="icon-only"
              label="Expand sidebar"
              icon="next"
              onClick={() => setCollapsed(false)}
            />
          ) : (
            <Sidebar {...navigation} onCollapse={() => setCollapsed(true)} />
          )}
        </aside>
        <dialog
          aria-label="Workspace navigation"
          ref={drawer}
          className="m-0 h-dvh max-h-none w-[300px] max-w-[90vw] bg-surface backdrop:bg-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) drawer.current?.close()
          }}
        >
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between p-4">
              <BrandLockup />
              <Button
                variant="icon-only"
                label="Close navigation"
                icon="close"
                onClick={() => drawer.current?.close()}
              />
            </div>
            <Sidebar
              {...navigation}
              onNavigate={(id) => {
                drawer.current?.close()
                navigation.onNavigate(id)
              }}
            />
          </div>
        </dialog>
        <main className="min-w-0 flex-1 overflow-auto p-4 sm:p-10">{children}</main>
      </div>
    </div>
  )
}
