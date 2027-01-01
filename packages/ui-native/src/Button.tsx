import { useState, useRef, useEffect } from 'react'
import { buttonStyle, type ButtonOptions, type PreviewState } from '@repo/shared'
import { Icon } from './Icon'
import { Pressable, Text, type PressableProps, Animated, Easing } from 'react-native'
import colors from '@repo/shared/design/colors.json'

function Spinner({ color }: { color: string }) {
  const rotation = useRef(new Animated.Value(0)).current
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    )
    loop.start()
    return () => loop.stop()
  }, [rotation])
  return (
    <Animated.View
      style={{
        transform: [
          { rotate: rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
        ],
      }}
    >
      <Icon name="loading" color={color} />
    </Animated.View>
  )
}

type Props = ButtonOptions & Omit<PressableProps, 'children' | 'style'>

export function Button(props: Props) {
  return <ButtonView {...props} />
}

export function ButtonView({
  variant = 'primary',
  icon,
  label,
  compact = false,
  size = compact ? 'small' : 'medium',
  fullWidth,
  loading,
  disabled,
  children,
  previewState,
  ...props
}: Props & { previewState?: PreviewState }) {
  const [hover, setHover] = useState(false)
  const [pressed, setPressed] = useState(false)
  const [focus, setFocus] = useState(false)
  const blocked = !!(loading || disabled)
  const iconOnly = variant === 'icon-only'
  const state = loading
    ? 'loading'
    : disabled
      ? 'disabled'
      : (previewState ?? (pressed ? 'pressed' : focus ? 'focused' : hover ? 'hover' : 'default'))
  const styles = buttonStyle(variant, size, fullWidth, state, compact)
  const color = colors[styles.color]
  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      accessibilityLabel={label ?? props.accessibilityLabel}
      disabled={blocked}
      accessibilityState={{ ...props.accessibilityState, disabled: blocked, busy: !!loading }}
      hitSlop={props.hitSlop ?? (size === 'small' ? 4 : undefined)}
      onHoverIn={(e) => {
        setHover(true)
        props.onHoverIn?.(e)
      }}
      onHoverOut={(e) => {
        setHover(false)
        props.onHoverOut?.(e)
      }}
      onPressIn={(e) => {
        setPressed(true)
        props.onPressIn?.(e)
      }}
      onPressOut={(e) => {
        setPressed(false)
        props.onPressOut?.(e)
      }}
      onFocus={(e) => {
        setFocus(true)
        props.onFocus?.(e)
      }}
      onBlur={(e) => {
        setFocus(false)
        props.onBlur?.(e)
      }}
      className={styles.container + ' self-center'}
    >
      {loading ? (
        <Spinner color={color} />
      ) : icon ? (
        <Icon name={icon} size={compact ? 'small' : 'medium'} color={color} />
      ) : null}
      {!iconOnly && <Text className={styles.text}>{loading ? 'Loading' : children}</Text>}
    </Pressable>
  )
}
