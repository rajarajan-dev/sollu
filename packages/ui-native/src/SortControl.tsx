import { Pressable, Text } from 'react-native'
import { sortAction, type SortControlProps } from '@repo/shared'
import { Icon } from './Icon'
import colors from '@repo/shared/design/colors.json'
export function SortControl(props: SortControlProps) {
  const { icon, next, description } = sortAction(props)
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={description}
      accessibilityState={{ disabled: props.disabled }}
      disabled={props.disabled}
      onPress={() => props.onChange(next)}
      className={
        'min-h-control-md flex-row items-center justify-center gap-1 rounded-control bg-background px-5 active:bg-selected ' +
        (props.disabled ? 'opacity-50' : '')
      }
    >
      <Text className="font-button text-field-label text-ink">{props.label}</Text>
      <Icon name={icon} size="small" color={colors.ink} />
    </Pressable>
  )
}
