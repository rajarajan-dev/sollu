import { useState } from 'react'
import { Pressable, View, Text, Keyboard } from 'react-native'
import { selectStyle, type SelectProps } from '@repo/shared'
import { ChoiceSheet } from './ChoiceSheet'
import { Icon } from './Icon'

export function Select(props: SelectProps) {
  const { label, options, value, onChange, disabled, error, success, variant } = props
  const [open, setOpen] = useState(false)
  const style = selectStyle(props)
  const current = options.find((o) => o.value === value)
  return (
    <View className="w-full">
      <Pressable
        accessibilityRole="combobox"
        accessibilityLabel={label}
        accessibilityValue={{ text: current?.label ?? label }}
        accessibilityHint={error || success}
        accessibilityState={{ expanded: open, disabled }}
        disabled={disabled}
        onPress={() => {
          Keyboard.dismiss()
          setOpen(true)
        }}
        className={
          style.box +
          ' flex-row items-center justify-between gap-2 px-4 active:border-focus focus:border-focus ' +
          (disabled ? 'opacity-60' : '')
        }
      >
        <Text numberOfLines={1} className={style.text + ' shrink'}>
          {current?.label ?? label}
        </Text>
        <Icon name="down" size={variant === 'filter' ? 'small' : 'medium'} />
      </Pressable>
      {(error || success) && (
        <Text
          accessibilityLiveRegion="polite"
          className={'mt-2 font-field text-field ' + (error ? 'text-error' : 'text-success')}
        >
          {error || success}
        </Text>
      )}
      {open && !disabled && (
        <ChoiceSheet
          label={label}
          actions={options}
          selected={value}
          onAction={onChange}
          onClose={() => setOpen(false)}
        />
      )}
    </View>
  )
}
