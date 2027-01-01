import { View } from 'react-native'
import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-native'
import { PageSizeSelector } from './PageSizeSelector'
import type { PageSizeSelectorProps } from '@repo/shared'
function Example(props: PageSizeSelectorProps) {
  const [value, setValue] = useState(props.value)
  return (
    <PageSizeSelector
      {...props}
      value={value}
      onChange={(size) => {
        setValue(size)
        props.onChange?.(size)
      }}
    />
  )
}
const meta: Meta<typeof PageSizeSelector> = {
  title: 'Data Display/Page Size Selector',
  component: PageSizeSelector,
  args: { value: 8 },
  render: (args) => (
    <View className="flex-1 justify-center bg-surface px-4">
      <Example key={args.value} {...args} />
    </View>
  ),
}
export default meta
type Story = StoryObj<typeof PageSizeSelector>
export const Default: Story = {}
export const CustomSizes: Story = { args: { value: 25, sizes: [10, 25, 50, 100] } }
export const Disabled: Story = { args: { disabled: true } }
