import { ShieldCheck } from 'lucide-react'

export function HeaderBrand() {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <ShieldCheck className="hidden shrink-0 text-blue-600 sm:block" size={22} />
      <h1 className="truncate text-lg font-semibold tracking-tight sm:text-xl">Admin Portal</h1>
    </div>
  )
}
