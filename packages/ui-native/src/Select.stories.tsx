import { View } from 'react-native'
import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-native'
import type { SelectProps } from '@repo/shared'
import { Select } from './Select'

function Example(props: SelectProps) {
  const [value, setValue] = useState(props.value)
  return (
    <Select
      {...props}
      value={value}
      onChange={(v) => {
        setValue(v)
        props.onChange?.(v)
      }}
    />
  )
}
const meta: Meta<typeof Select> = {
  title: 'Forms/Select',
  component: Select,
  args: {
    label: 'Review status',
    value: '',
    options: [
      { value: 'pending', label: 'Pending review' },
      { value: 'approved', label: 'Approved' },
      { value: 'draft', label: 'Draft' },
    ],
  },
  decorators: [
    (Story) => (
      <View className="flex-1 justify-center bg-surface px-4 items-center">
        <Story />
      </View>
    ),
  ],
  render: (props) => <Example key={props.value} {...props} />,
}
export default meta
type Story = StoryObj<typeof Select>
export const Default: Story = {}
export const Selected: Story = { args: { value: 'approved' } }
export const Disabled: Story = { args: { disabled: true } }
export const ErrorState: Story = { args: { error: 'Choose a review status' } }
export const Success: Story = { args: { value: 'approved', success: 'Status confirmed' } }
export const AllStatuses: Story = {
  args: {
    variant: 'filter',
    options: [
      { value: '', label: 'All statuses' },
      { value: 'approved', label: 'Approved' },
      { value: 'pending', label: 'Pending' },
      { value: 'draft', label: 'Draft' },
    ],
  },
}
export const PartOfSpeech: Story = {
  args: {
    variant: 'filter',
    label: 'Part of speech',
    options: [
      { value: '', label: 'Part of speech' },
      { value: 'noun', label: 'Noun' },
      { value: 'verb', label: 'Verb' },
      { value: 'adjective', label: 'Adjective' },
      { value: 'adverb', label: 'Adverb' },
    ],
  },
}
export const PageSize: Story = {
  args: {
    variant: 'filter',
    label: 'Rows per page',
    value: '8',
    options: ['8', '16', '32'].map((value) => ({ value, label: value + ' per page' })),
  },
}
