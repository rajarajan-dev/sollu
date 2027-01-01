import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { SortControlProps } from '@repo/shared'
import { SortControl } from './SortControl'

function Example(props: SortControlProps) {
  const [direction, setDirection] = useState(props.direction)
  return (
    <SortControl
      {...props}
      direction={direction}
      onChange={(v) => {
        setDirection(v)
        props.onChange?.(v)
      }}
    />
  )
}
const meta: Meta<typeof SortControl> = {
  title: 'Filters/SortControl',
  component: SortControl,
  args: { label: 'Modified', direction: 'desc' },
  argTypes: { direction: { control: 'select', options: ['asc', 'desc'] } },
  decorators: [
    (Story) => (
      <div className="flex w-[min(90vw,320px)] justify-center rounded-card bg-surface p-4">
        <Story />
      </div>
    ),
  ],
  render: (props) => <Example key={props.direction} {...props} />,
}
export default meta
type Story = StoryObj<typeof SortControl>
export const Descending: Story = {}
export const Ascending: Story = { args: { direction: 'asc' } }
export const Disabled: Story = { args: { disabled: true } }
