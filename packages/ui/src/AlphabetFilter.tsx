import { alphabet, type AlphabetFilterProps } from '@repo/shared'
export function AlphabetFilter({ value, onChange, disabled }: AlphabetFilterProps) {
  return (
    <div
      role="group"
      aria-label="Filter by first letter"
      className="flex w-full overflow-x-auto py-1"
    >
      {alphabet.map((letter) => (
        <button
          type="button"
          key={letter}
          disabled={disabled}
          aria-pressed={letter === value}
          onClick={() => onChange(letter)}
          className="min-h-control-md min-w-8 shrink-0 rounded-control px-2 font-button font-action text-field-label text-primary hover:bg-selected focus-visible:-outline-offset-2 focus-visible:outline-focus aria-pressed:bg-primary aria-pressed:text-surface disabled:opacity-50"
        >
          {letter}
        </button>
      ))}
    </div>
  )
}
