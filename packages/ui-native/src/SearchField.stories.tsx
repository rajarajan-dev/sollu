import { View, Text } from 'react-native'
import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-native'
import type { SearchFieldProps } from '@repo/shared'
import { SearchField } from './SearchField'

function Example(props: SearchFieldProps) {
  const [value, setValue] = useState(props.value)
  const [submitted, setSubmitted] = useState('')
  return (
    <View className="w-full gap-2 flex flex-col">
      <SearchField
        {...props}
        value={value}
        onChange={(v) => {
          setValue(v)
          setSubmitted('')
          props.onChange?.(v)
        }}
        onSearch={(v) => {
          setSubmitted(v)
          props.onSearch?.(v)
        }}
      />
      {!!submitted && (
        <Text className="font-field text-field text-muted">Search for “{submitted}”</Text>
      )}
    </View>
  )
}
const meta: Meta<typeof SearchField> = {
  title: 'Forms/SearchField',
  component: SearchField,
  args: { scope: 'library', value: '' },
  argTypes: { scope: { control: 'select', options: ['library', 'workspace'] } },
  decorators: [
    (Story) => (
      <View className="flex-1 justify-center bg-surface px-4">
        <Story />
      </View>
    ),
  ],
  render: (props) => <Example key={props.value} {...props} />,
}
export default meta
type Story = StoryObj<typeof SearchField>
export const Library: Story = {}
export const Workspace: Story = { args: { scope: 'workspace' } }
export const Filled: Story = { args: { value: 'Benevolent' } }
export const Disabled: Story = { args: { disabled: true } }
