import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { PageSizeSelector } from './PageSizeSelector'
import type { PageSizeSelectorProps } from '@repo/shared'
function Example(props: PageSizeSelectorProps) {
  const [value, setValue] = useState(props.value)
  return (
    <PageSizeSelector
      {...props}
      value={value}
      onChange={(size) => {
        setValue(size)
        props.onChange?.(size)
      }}
    />
  )
}
const meta: Meta<typeof PageSizeSelector> = {
  title: 'Data Display/Page Size Selector',
  component: PageSizeSelector,
  args: { value: 8 },
  render: (args) => (
    <div className="w-[min(94vw,180px)] rounded-card bg-surface p-3">
      <Example key={args.value} {...args} />{' '}
    </div>
  ),
}
export default meta
type Story = StoryObj<typeof PageSizeSelector>
export const Default: Story = {}
export const CustomSizes: Story = { args: { value: 25, sizes: [10, 25, 50, 100] } }
export const Disabled: Story = { args: { disabled: true } }
