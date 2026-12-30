import { ActivityIndicator, Pressable, Text, type PressableProps } from 'react-native'
import colors from '@repo/shared/design/colors.json'
type Props = Omit<PressableProps, 'children' | 'style'> & {
  children: string
  loading?: boolean
}

export function Button(props: Props) {
  return <ButtonView {...props} />
}

// Story previews can reproduce pointer and keyboard states on touch devices.
export function ButtonView({
  children,
  disabled,
  loading,
  previewState,
  ...props
}: Props & {
  previewState?: 'hover' | 'pressed' | 'focused'
}) {
  const blocked = !!disabled || !!loading
  const state = loading
    ? 'bg-primary'
    : disabled
      ? 'bg-disabled'
      : previewState === 'pressed'
        ? 'bg-pressed'
        : previewState === 'hover'
          ? 'bg-hover'
          : 'bg-primary hover:bg-hover active:bg-pressed'
  const focus =
    !blocked && previewState === 'focused'
      ? 'border-focus'
      : 'border-transparent focus:border-focus'
  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      disabled={blocked}
      accessibilityState={{ ...props.accessibilityState, disabled: blocked, busy: !!loading }}
      className={`min-h-control-md min-w-[204px] flex-row items-center justify-center self-center gap-button-gap rounded-[8px] border-2 px-button-pad ${state} ${focus}`}
    >
      {loading && <ActivityIndicator color={colors.surface} size="small" />}
      <Text
        className={`font-button text-button tracking-normal ${disabled && !loading ? 'text-muted' : 'text-surface'}`}
      >
        {loading ? 'Loading' : children}
      </Text>
    </Pressable>
  )
}
