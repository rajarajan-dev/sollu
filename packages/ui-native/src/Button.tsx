import { useState } from 'react'
import { ActivityIndicator, Pressable, Text, type PressableProps } from 'react-native'
import colors from '@repo/shared/design/colors.json'
import sizes from '@repo/shared/design/sizing.json'
import typeScale from '@repo/shared/design/typography.json'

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
  const [hover, setHover] = useState(false)
  const [focus, setFocus] = useState(false)
  const inactive = !!disabled && !loading
  const blocked = !!disabled || !!loading
  const color = inactive ? colors.muted : colors.surface
  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      disabled={blocked}
      accessibilityState={{ ...props.accessibilityState, disabled: blocked, busy: !!loading }}
      onHoverIn={(e) => {
        setHover(true)
        props.onHoverIn?.(e)
      }}
      onHoverOut={(e) => {
        setHover(false)
        props.onHoverOut?.(e)
      }}
      onFocus={(e) => {
        setFocus(true)
        props.onFocus?.(e)
      }}
      onBlur={(e) => {
        setFocus(false)
        props.onBlur?.(e)
      }}
      style={({ pressed }) => ({
        minHeight: sizes.height.medium,
        minWidth: 204,
        paddingHorizontal: sizes.space[16],
        borderRadius: 8,
        borderWidth: 2,
        alignSelf: 'center',
        borderColor:
          !blocked && (focus || previewState === 'focused') ? colors.focus : 'transparent',
        backgroundColor: inactive
          ? colors.disabled
          : loading
            ? colors.primary
            : pressed || previewState === 'pressed'
              ? colors.pressed
              : hover || previewState === 'hover'
                ? colors.hover
                : colors.primary,
        flexDirection: 'row',
        gap: sizes.space[8],
        alignItems: 'center',
        justifyContent: 'center',
      })}
    >
      {loading && <ActivityIndicator color={color} size="small" />}
      <Text style={{ ...typeScale.english.button.mobile, fontFamily: 'Inter_600SemiBold', color }}>
        {loading ? 'Loading' : children}
      </Text>
    </Pressable>
  )
}
