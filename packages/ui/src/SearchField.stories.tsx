import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { SearchFieldProps } from '@repo/shared'
import { SearchField } from './SearchField'

function Example(props: SearchFieldProps) {
  const [value, setValue] = useState(props.value)
  const [submitted, setSubmitted] = useState('')
  return (
    <div className="w-full gap-2 flex flex-col">
      <SearchField
        {...props}
        value={value}
        onChange={(v) => {
          setValue(v)
          setSubmitted('')
          props.onChange?.(v)
        }}
        onSearch={(v) => {
          setSubmitted(v)
          props.onSearch?.(v)
        }}
      />
      {!!submitted && (
        <span className="font-field text-field text-muted">Search for “{submitted}”</span>
      )}
    </div>
  )
}
const meta: Meta<typeof SearchField> = {
  title: 'Forms/SearchField',
  component: SearchField,
  args: { scope: 'library', value: '' },
  argTypes: { scope: { control: 'select', options: ['library', 'workspace'] } },
  decorators: [
    (Story) => (
      <div className="flex w-[min(90vw,560px)] justify-center rounded-card bg-surface p-4">
        <Story />
      </div>
    ),
  ],
  render: (props) => <Example key={props.value} {...props} />,
}
export default meta
type Story = StoryObj<typeof SearchField>
export const Library: Story = {}
export const Workspace: Story = { args: { scope: 'workspace' } }
export const Filled: Story = { args: { value: 'Benevolent' } }
export const Disabled: Story = { args: { disabled: true } }
