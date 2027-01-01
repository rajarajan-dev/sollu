import { Pressable, Text, View } from 'react-native'
import { checkboxBox, type CheckboxProps } from '@repo/shared'
import colors from '@repo/shared/design/colors.json'
import { Icon } from './Icon'

export function Checkbox({ checked, disabled, label, hideLabel, onCheckedChange }: CheckboxProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked, disabled: !!disabled }}
      disabled={disabled}
      onPress={() => onCheckedChange(checked !== true)}
      className={
        'min-h-control-md min-w-control-md flex-row items-center self-start gap-2 rounded-control active:opacity-75 focus:bg-selected ' +
        (hideLabel ? 'justify-center' : '')
      }
    >
      <View className={checkboxBox(checked, disabled)}>
        {checked === 'mixed' ? (
          <View className="h-[2px] w-[10px] bg-surface" />
        ) : (
          checked && <Icon name="check" size="small" color={colors.surface} />
        )}
      </View>
      {!hideLabel && (
        <Text className={'shrink font-field text-field ' + (disabled ? 'text-muted' : 'text-ink')}>
          {label}
        </Text>
      )}
    </Pressable>
  )
}
