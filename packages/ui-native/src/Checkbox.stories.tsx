import { View } from 'react-native'
import { useState } from 'react'
import type { CheckboxProps } from '@repo/shared'
import type { Meta, StoryObj } from '@storybook/react-native'
import { Checkbox } from './Checkbox'
const meta: Meta<typeof Checkbox> = {
  title: 'Forms/Checkbox',
  component: Checkbox,
  decorators: [
    (Story) => (
      <View className="flex-1 justify-center items-center bg-background px-4">
        <View>
          <Story />
        </View>
      </View>
    ),
  ],
  args: { label: 'Select Meticulous', checked: false },
  argTypes: { checked: { control: 'select', options: [false, true, 'mixed'] } },
  render: (args) => <Interactive key={String(args.checked)} {...args} />,
}
export default meta
type Story = StoryObj<typeof Checkbox>
function Interactive(props: CheckboxProps) {
  const [value, setValue] = useState(props.checked)
  return (
    <Checkbox
      {...props}
      checked={value}
      onCheckedChange={(next) => {
        setValue(next)
        props.onCheckedChange?.(next)
      }}
    />
  )
}
export const Unchecked: Story = { args: { checked: false } }
export const Checked: Story = { args: { checked: true } }
export const Mixed: Story = { args: { checked: 'mixed', label: 'Select all words' } }
export const Disabled: Story = { args: { disabled: true, checked: false } }
export const DisabledChecked: Story = { args: { disabled: true, checked: true } }
export const TableRow: Story = { args: { hideLabel: true, checked: false } }
