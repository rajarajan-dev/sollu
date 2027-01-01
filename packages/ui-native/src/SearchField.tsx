import { useRef, useState } from 'react'
import { TextInput, Pressable, View } from 'react-native'
import { searchHints, type SearchFieldProps } from '@repo/shared'
import colors from '@repo/shared/design/colors.json'
import { Icon } from './Icon'

export function SearchField({
  scope = 'library',
  placeholder = searchHints[scope],
  label,
  value,
  onChange,
  onSearch,
  disabled,
}: SearchFieldProps) {
  const input = useRef<TextInput>(null)
  const [focused, setFocused] = useState(false)
  const global = scope === 'workspace'
  return (
    <View
      className={
        'w-full flex-row items-center rounded-control border bg-background ' +
        (global ? 'h-[48px] ' : 'h-control-md ') +
        (focused ? 'border-focus' : 'border-transparent') +
        (disabled ? ' opacity-50' : '')
      }
    >
      <TextInput
        ref={input}
        accessibilityLabel={label ?? placeholder}
        accessibilityState={{ disabled }}
        editable={!disabled}
        value={value}
        placeholder={placeholder}
        placeholderTextColor={global ? colors.muted : colors.ink}
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        onChangeText={onChange}
        onSubmitEditing={(e) => onSearch?.(e.nativeEvent.text)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className={
          'h-full flex-1 px-4 py-0 text-ink ' +
          (global ? 'font-field text-[16px]' : 'font-button text-field-label')
        }
      />
      {!!value && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          disabled={disabled}
          className="h-control-md w-control-md items-center justify-center"
          onPress={() => {
            onChange('')
            input.current?.focus()
          }}
        >
          <Icon name="close" size="small" />
        </Pressable>
      )}
    </View>
  )
}
