import { useEffect, useId, useRef, useState } from 'react'
import type { ActionMenuProps } from '@repo/shared'
import { Icon } from './Icon'

export function ActionMenu({ label, actions, onAction, disabled }: ActionMenuProps) {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const blocked = disabled || actions.every((a) => a.disabled)
  function close() {
    panel.current?.hidePopover()
    trigger.current?.focus()
  }
  function items() {
    return Array.from(panel.current?.querySelectorAll<HTMLButtonElement>('button:enabled') ?? [])
  }
  function show(last = false) {
    const menu = panel.current,
      button = trigger.current
    if (!menu || !button) return
    menu.showPopover()
    const rect = button.getBoundingClientRect()
    const left = Math.max(
      8,
      Math.min(rect.right - menu.offsetWidth, window.innerWidth - menu.offsetWidth - 8)
    )
    const top =
      rect.bottom + menu.offsetHeight + 12 < window.innerHeight
        ? rect.bottom + 4
        : Math.max(8, rect.top - menu.offsetHeight - 4)
    menu.style.left = left + 'px'
    menu.style.top = top + 'px'
    items()
      .at(last ? -1 : 0)
      ?.focus()
  }
  useEffect(() => {
    if (!open) return
    const menu = panel.current
    function dismiss(e: Event) {
      if (!menu?.contains(e.target as Node)) menu?.hidePopover()
    }
    if (blocked) menu?.hidePopover()
    window.addEventListener('resize', dismiss)
    document.addEventListener('scroll', dismiss, true)
    return () => {
      window.removeEventListener('resize', dismiss)
      document.removeEventListener('scroll', dismiss, true)
    }
  }, [open, blocked])
  return (
    <>
      <button
        type="button"
        ref={trigger}
        aria-label={label}
        disabled={blocked}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={id}
        popoverTarget={id}
        className="inline-flex h-control-md w-control-md items-center justify-center rounded-control text-primary hover:bg-selected focus-visible:outline-focus aria-expanded:bg-selected disabled:opacity-50"
        onClick={(event) => {
          event.preventDefault()
          if (panel.current?.matches(':popover-open')) close()
          else show()
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            show(e.key === 'ArrowUp')
          }
        }}
      >
        <Icon name="ellipsis" color="currentColor" />
      </button>
      <div
        ref={panel}
        id={id}
        popover="auto"
        role="menu"
        aria-label={label}
        onToggle={(e) => setOpen(e.currentTarget.matches(':popover-open'))}
        onBlur={(e) => {
          if (
            e.relatedTarget &&
            !e.currentTarget.contains(e.relatedTarget) &&
            e.relatedTarget !== trigger.current
          )
            e.currentTarget.hidePopover()
        }}
        onKeyDown={(e) => {
          const list = items(),
            index = list.indexOf(e.target as HTMLButtonElement)
          if (e.key === 'Escape') {
            e.preventDefault()
            close()
            return
          }
          if (e.key === 'Tab') {
            close()
            return
          }
          const target = (
            {
              Home: 0,
              End: list.length - 1,
              ArrowDown: (index + 1) % list.length,
              ArrowUp: (index + list.length - 1) % list.length,
            } as Record<string, number>
          )[e.key]
          if (target !== undefined) {
            e.preventDefault()
            list[target]?.focus()
          }
        }}
        className="fixed inset-auto m-0 max-h-[calc(100dvh-16px)] w-48 max-w-[calc(100vw-16px)] overflow-y-auto rounded-card border border-border bg-surface p-1 shadow-card"
      >
        {actions.map((a) => (
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            key={a.value}
            disabled={a.disabled}
            onClick={() => {
              close()
              onAction(a.value)
            }}
            className={
              'block min-h-control-md w-full rounded-control px-3 text-left font-field text-field hover:bg-selected focus:bg-selected focus:outline-none disabled:opacity-50 ' +
              (a.destructive ? 'text-error' : 'text-ink')
            }
          >
            {a.label}
          </button>
        ))}
      </div>
    </>
  )
}
