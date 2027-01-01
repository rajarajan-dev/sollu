import type { Meta, StoryObj } from '@storybook/react-vite'
import { Badge } from './Badge'
const meta: Meta<typeof Badge> = {
  title: 'Data Display/Badge',
  component: Badge,
  decorators: [
    (Story) => (
      <div className="flex justify-center">
        <Story />
      </div>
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
    <div className="flex flex-wrap gap-3">
      <Badge status="approved" />
      <Badge status="pending" />
      <Badge status="draft" />
    </div>
  ),
}
