import { AdminHeader } from '../components/admin-header/AdminHeader'
import { Outlet } from 'react-router-dom'

export function AdminPortalScreen() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AdminHeader />
      <main className="min-h-[calc(100vh-4rem)] p-4 sm:p-6 lg:ml-64">
        <Outlet />
      </main>
    </div>
  )
}
