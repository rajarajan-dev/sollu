import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { ButtonView } from './Button'
import colors from '@repo/shared/design/colors.json'

const meta: Meta<typeof ButtonView> = {
  title: 'Buttons/Primary',
  component: ButtonView,
  args: { children: 'Save changes' },
  decorators: [
    (Story) => (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.background }}>
        <Story />
      </View>
    ),
  ],
}
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Hover: Story = { args: { previewState: 'hover' } }
export const Pressed: Story = { args: { previewState: 'pressed' } }
export const Focused: Story = { args: { previewState: 'focused' } }
export const Disabled: Story = { args: { disabled: true } }
export const Loading: Story = { args: { loading: true } }
