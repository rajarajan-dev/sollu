import { View } from 'react-native'
import type { Meta, StoryObj } from '@storybook/react-native'
import { Avatar } from './Avatar'
const meta: Meta<typeof Avatar> = {
  title: 'Data Display/Avatar',
  component: Avatar,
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
type Story = StoryObj<typeof Avatar>
export const Initials: Story = { args: { name: 'Raja Anand' } }
export const SingleName: Story = { args: { name: 'Maya' } }
export const CustomInitials: Story = { args: { name: 'Workspace administrator', initials: 'RA' } }
export const Fallback: Story = { args: { name: '' } }
