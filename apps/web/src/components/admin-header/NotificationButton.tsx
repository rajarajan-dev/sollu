import { Bell } from 'lucide-react'

export function NotificationButton() {
  return (
    <button
      type="button"
      aria-label="View notifications"
      title="Notifications"
      className="relative inline-flex size-10 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
    >
      <Bell size={20} />
      <span className="absolute right-2 top-2 size-2 rounded-full bg-red-500 ring-2 ring-white" />
    </button>
  )
}
