import type { Meta, StoryObj } from '@storybook/react-native'
import { TextField, PasswordField } from './TextField'
import { View } from 'react-native'
const wrap = (Story: React.ComponentType) => (
  <View className="flex-1 justify-center bg-background px-4">
    <Story />
  </View>
)
const meta: Meta<typeof TextField> = {
  title: 'Forms/Text Field',
  component: TextField,
  decorators: [wrap],
  args: { type: 'email', label: 'Email address', placeholder: 'Email address' },
}
export default meta
type Story = StoryObj<typeof TextField>
export const Default: Story = {}
export const Focused: Story = { args: { autoFocus: true } }
export const Filled: Story = { args: { defaultValue: 'maya@example.com' } }
export const Disabled: Story = { args: { disabled: true } }
export const Invalid: Story = { args: { error: 'Enter a valid email' } }
export const Success: Story = {
  args: { defaultValue: 'maya@example.com', success: 'Valid email address' },
}
export const Helper: Story = {
  args: {
    type: 'text',
    label: 'Word name',
    placeholder: 'Word name',
    helper: 'Use a unique filename',
  },
}
export const Password: Story = {
  args: { label: 'Password', placeholder: 'Password', type: 'password', defaultValue: 'example1' },
  render: (args) => <PasswordField {...args} />,
}
