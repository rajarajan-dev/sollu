import { ScrollView, Pressable, Text } from 'react-native'
import { alphabet, type AlphabetFilterProps } from '@repo/shared'
export function AlphabetFilter({ value, onChange, disabled }: AlphabetFilterProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      className="w-full grow-0"
    >
      {alphabet.map((letter) => (
        <Pressable
          key={letter}
          accessibilityRole="button"
          accessibilityLabel={letter === 'All' ? 'All letters' : letter}
          disabled={disabled}
          accessibilityState={{ selected: letter === value, disabled }}
          onPress={() => onChange(letter)}
          className={
            'min-h-control-md min-w-control-md items-center justify-center rounded-control ' +
            (letter === value ? 'bg-primary' : 'active:bg-selected') +
            (disabled ? ' opacity-50' : '')
          }
        >
          <Text
            className={
              'font-button text-field-label ' + (letter === value ? 'text-surface' : 'text-primary')
            }
          >
            {letter}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  )
}
