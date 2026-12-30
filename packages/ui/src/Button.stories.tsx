import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from './Button'

const meta = {
  title: 'Buttons/Primary',
  component: Button,
  args: { children: 'Save changes' },
} satisfies Meta<typeof Button>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Hover: Story = { render: (args) => <Button {...args} data-preview="hover" /> }
export const Pressed: Story = { render: (args) => <Button {...args} data-preview="pressed" /> }
export const Focused: Story = { render: (args) => <Button {...args} data-preview="focused" /> }
export const Disabled: Story = { args: { disabled: true } }
export const Loading: Story = { args: { loading: true } }
