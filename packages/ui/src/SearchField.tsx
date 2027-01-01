import { useEffect, useRef } from 'react'
import { searchHints, type SearchFieldProps } from '@repo/shared'
import { Icon } from './Icon'

export function SearchField({
  scope = 'library',
  placeholder = searchHints[scope],
  label,
  value,
  onChange,
  onSearch,
  disabled,
}: SearchFieldProps) {
  const input = useRef<HTMLInputElement>(null)
  const global = scope === 'workspace'
  useEffect(() => {
    if (!global || disabled) return
    function shortcut(e: KeyboardEvent) {
      if (
        (e.metaKey || e.ctrlKey) &&
        !e.altKey &&
        e.key.toLowerCase() === 'k' &&
        !e.defaultPrevented
      ) {
        e.preventDefault()
        input.current?.focus()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [global, disabled])
  return (
    <div
      className={
        'flex w-full items-center rounded-control bg-background focus-within:ring-2 focus-within:ring-focus ' +
        (global ? 'h-[48px]' : 'h-control-md') +
        (disabled ? ' opacity-50' : '')
      }
    >
      <input
        ref={input}
        type="search"
        aria-label={label ?? placeholder}
        aria-keyshortcuts={global ? 'Meta+K Control+K' : undefined}
        placeholder={placeholder}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return
          if (e.key === 'Enter' && onSearch) {
            e.preventDefault()
            onSearch(value)
          }
          if (e.key === 'Escape' && value) {
            e.preventDefault()
            onChange('')
          }
        }}
        className={
          'h-full min-w-0 flex-1 bg-transparent px-4 text-ink outline-none [&::-webkit-search-cancel-button]:hidden ' +
          (global
            ? 'font-field text-base placeholder:text-muted'
            : 'font-button font-action text-field-label placeholder:text-center placeholder:text-ink')
        }
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          disabled={disabled}
          className="flex h-control-md w-control-md items-center justify-center rounded-control hover:bg-selected focus-visible:outline-focus"
          onClick={() => {
            onChange('')
            input.current?.focus()
          }}
        >
          <Icon name="close" size="small" />
        </button>
      ) : (
        global && (
          <kbd aria-hidden="true" className="pr-4 font-field text-field text-muted">
            {typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
              ? '⌘ K'
              : 'Ctrl K'}
          </kbd>
        )
      )}
    </div>
  )
}
