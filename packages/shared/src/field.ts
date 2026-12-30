export type FieldProps = {
  label: string
  helper?: string
  error?: string
  success?: string
  disabled?: boolean
  type?: 'text' | 'email' | 'password'
}

export function fieldStyle({ disabled, error, success, helper }: FieldProps, focused: boolean) {
  const tone = disabled ? 'muted' : error ? 'error' : success ? 'success' : 'ink'
  const border = disabled
    ? 'bg-border border-border'
    : focused
      ? 'bg-surface border-focus'
      : error
        ? 'bg-surface border-error'
        : success
          ? 'bg-surface border-success'
          : 'bg-surface border-border'
  return {
    tone,
    container:
      'flex flex-row items-center h-control-lg rounded-control ' +
      border +
      (focused && !disabled ? ' border-2' : ' border'),
    input:
      'flex-1 min-w-0 px-4 py-0 font-field text-field ' +
      { muted: 'text-muted', error: 'text-error', success: 'text-success', ink: 'text-ink' }[tone],
    note: error || success || helper,
    noteClass:
      'font-field text-field ' + (error ? 'text-error' : success ? 'text-success' : 'text-muted'),
  } as const
}
