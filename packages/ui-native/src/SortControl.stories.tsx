import { View } from 'react-native'
import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-native'
import type { SortControlProps } from '@repo/shared'
import { SortControl } from './SortControl'

function Example(props: SortControlProps) {
  const [direction, setDirection] = useState(props.direction)
  return (
    <SortControl
      {...props}
      direction={direction}
      onChange={(v) => {
        setDirection(v)
        props.onChange?.(v)
      }}
    />
  )
}
const meta: Meta<typeof SortControl> = {
  title: 'Filters/SortControl',
  component: SortControl,
  args: { label: 'Modified', direction: 'desc' },
  argTypes: { direction: { control: 'select', options: ['asc', 'desc'] } },
  decorators: [
    (Story) => (
      <View className="flex-1 justify-center bg-surface px-4">
        <Story />
      </View>
    ),
  ],
  render: (props) => <Example key={props.direction} {...props} />,
}
export default meta
type Story = StoryObj<typeof SortControl>
export const Descending: Story = {}
export const Ascending: Story = { args: { direction: 'asc' } }
export const Disabled: Story = { args: { disabled: true } }
