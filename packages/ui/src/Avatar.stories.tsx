import type { Meta, StoryObj } from '@storybook/react-vite'
import { Avatar } from './Avatar'
const meta: Meta<typeof Avatar> = {
  title: 'Data Display/Avatar',
  component: Avatar,
  decorators: [
    (Story) => (
      <div className="flex justify-center">
        <Story />
      </div>
    ),
  ],
}
export default meta
type Story = StoryObj<typeof Avatar>
export const Initials: Story = { args: { name: 'Raja Anand' } }
export const SingleName: Story = { args: { name: 'Maya' } }
export const CustomInitials: Story = { args: { name: 'Workspace administrator', initials: 'RA' } }
export const Fallback: Story = { args: { name: '' } }
