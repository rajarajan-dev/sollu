import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { AlphabetFilterProps } from '@repo/shared'
import { AlphabetFilter } from './AlphabetFilter'

function Example(props: AlphabetFilterProps) {
  const [value, setValue] = useState(props.value)
  return (
    <AlphabetFilter
      {...props}
      value={value}
      onChange={(v) => {
        setValue(v)
        props.onChange?.(v)
      }}
    />
  )
}
const meta: Meta<typeof AlphabetFilter> = {
  title: 'Filters/AlphabetFilter',
  component: AlphabetFilter,
  args: { value: 'All' },
  decorators: [
    (Story) => (
      <div className="flex w-[min(90vw,980px)] justify-center rounded-card bg-surface p-4">
        <Story />
      </div>
    ),
  ],
  render: (props) => <Example key={props.value} {...props} />,
}
export default meta
type Story = StoryObj<typeof AlphabetFilter>
export const All: Story = {}
export const Selected: Story = { args: { value: 'B' } }
export const Disabled: Story = { args: { disabled: true } }
