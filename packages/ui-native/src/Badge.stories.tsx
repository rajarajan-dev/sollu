import { View } from 'react-native'
import type { Meta, StoryObj } from '@storybook/react-native'
import { Badge } from './Badge'
const meta: Meta<typeof Badge> = {
  title: 'Data Display/Badge',
  component: Badge,
  decorators: [
    (Story) => (
      <View className="flex-1 justify-center items-center bg-background px-4">
        <View>
          <Story />
        </View>
      </View>
    ),
  ],
}
export default meta
type Story = StoryObj<typeof Badge>
export const Approved: Story = { args: { status: 'approved' } }
export const Pending: Story = { args: { status: 'pending' } }
export const Draft: Story = { args: { status: 'draft' } }
export const AllStatuses: Story = {
  render: () => (
    <View className="flex flex-row flex-wrap gap-3">
      <Badge status="approved" />
      <Badge status="pending" />
      <Badge status="draft" />
    </View>
  ),
}
