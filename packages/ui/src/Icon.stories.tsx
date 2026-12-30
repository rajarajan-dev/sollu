import type { Meta, StoryObj } from '@storybook/react-vite'

import { iconNames } from '@repo/shared'
import { Icon } from './Icon'

const meta: Meta<typeof Icon> = {
  title: 'Foundations/Icons',
  component: Icon,
  args: { name: 'eye', size: 'large' },
  argTypes: {
    name: { control: 'select', options: iconNames },
    size: { control: 'select', options: ['small', 'medium', 'large'] },
    color: { control: 'color' },
  },
}
export default meta
type Story = StoryObj<typeof Icon>
export const Gallery: Story = {
  render: ({ size, color }) => (
    <div className="grid w-[min(90vw,960px)] grid-cols-2 gap-y-6 font-button text-ink sm:grid-cols-3 lg:grid-cols-4">
      {iconNames.map((name) => (
        <div key={name} className="flex items-center gap-3 capitalize">
          <span className="grid size-12 place-items-center rounded-lg bg-surface">
            <Icon name={name} size={size} color={color} />
          </span>
          {name}
        </div>
      ))}
    </div>
  ),
}
export const Playground: Story = {}
