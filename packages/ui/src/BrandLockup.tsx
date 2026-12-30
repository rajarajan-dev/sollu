export function BrandLockup() {
  return (
    <div className="flex flex-row items-center gap-3">
      <div className="flex h-brand-mark w-brand-mark items-center justify-center rounded-control bg-primary">
        <span aria-hidden="true" className="font-button font-action text-brand-mark text-surface">
          S
        </span>
      </div>
      <span className="font-button font-action text-brand-name text-ink">Sollu</span>
    </div>
  )
}
