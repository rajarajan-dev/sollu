import type { ComponentPropsWithoutRef } from 'react'

type Props = ComponentPropsWithoutRef<'button'> & { loading?: boolean }

export function Button({
  loading,
  disabled,
  type = 'button',
  children,
  className = '',
  ...props
}: Props) {
  const state = loading
    ? 'cursor-progress bg-primary text-surface'
    : disabled
      ? 'cursor-not-allowed bg-disabled text-muted'
      : 'cursor-pointer bg-primary text-surface hover:bg-hover active:bg-pressed data-[preview=hover]:bg-hover data-[preview=pressed]:bg-pressed'

  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={!!loading}
      className={`inline-flex min-h-control-md min-w-[204px] items-center justify-center gap-button-gap rounded-[8px] px-button-pad font-button text-button font-action tracking-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-[preview=focused]:outline-2 data-[preview=focused]:outline-offset-2 data-[preview=focused]:outline-focus ${state} ${className}`}
    >
      {loading ? (
        <>
          <span
            aria-hidden="true"
            className="size-icon-md rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin"
          />
          Loading
        </>
      ) : (
        children
      )}
    </button>
  )
}
