import { ChevronDown } from 'lucide-react'

export function AdminProfileButton() {
  return (
    <button
      type="button"
      aria-label="Open admin account menu"
      title="Admin account"
      className="flex items-center gap-2 rounded-lg p-1.5 text-left transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
    >
      <span className="inline-flex size-9 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
        AD
      </span>
      <span className="hidden min-w-0 sm:block">
        <span className="block truncate text-sm font-semibold text-slate-900">Admin User</span>
        <span className="block truncate text-xs text-slate-500">Administrator</span>
      </span>
      <ChevronDown className="hidden text-slate-500 sm:block" size={16} />
    </button>
  )
}
