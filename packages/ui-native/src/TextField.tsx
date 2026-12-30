import { useState } from 'react'
import { Text, TextInput, View, Pressable, type TextInputProps } from 'react-native'
import { fieldStyle, type FieldProps } from '@repo/shared'
import colors from '@repo/shared/design/colors.json'
import { Icon } from './Icon'

export type TextFieldProps = FieldProps &
  Omit<TextInputProps, 'secureTextEntry' | 'multiline' | 'className'>
export function TextField({
  label,
  helper,
  error,
  success,
  disabled,
  type = 'text',
  onFocus,
  onBlur,
  editable,
  ...props
}: TextFieldProps) {
  const [visible, setVisible] = useState(false)
  const [focused, setFocused] = useState(false)
  const style = fieldStyle({ label, helper, error, success, disabled }, focused)
  return (
    <View className="w-full gap-2">
      <Text className="font-button text-field-label text-ink">{label}</Text>
      <View className={style.container}>
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={style.note}
          keyboardType={type === 'email' ? 'email-address' : 'default'}
          autoComplete={type === 'email' ? 'email' : undefined}
          autoCapitalize={type === 'text' ? 'sentences' : 'none'}
          autoCorrect={type === 'text'}
          {...props}
          editable={!disabled && editable !== false}
          accessibilityState={{ ...props.accessibilityState, disabled }}
          secureTextEntry={type === 'password' && !visible}
          onFocus={(e) => {
            setFocused(true)
            onFocus?.(e)
          }}
          onBlur={(e) => {
            setFocused(false)
            onBlur?.(e)
          }}
          placeholderTextColor={colors[style.tone]}
          className={style.input + ' h-full'}
        />
        {type === 'password' && (
          <Pressable
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Hide password' : 'Show password'}
            className="mr-2 h-control-md w-control-md items-center justify-center"
            onPress={() => setVisible(!visible)}
          >
            <Icon name={visible ? 'eye-off' : 'eye'} size="large" />
          </Pressable>
        )}
      </View>
      {style.note && (
        <Text accessibilityLiveRegion="polite" className={style.noteClass}>
          {style.note}
        </Text>
      )}
    </View>
  )
}
export function PasswordField(props: Omit<TextFieldProps, 'type'>) {
  return <TextField autoComplete="current-password" {...props} type="password" />
}
