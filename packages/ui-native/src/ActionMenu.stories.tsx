import { View, Text } from 'react-native'
import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-native'
import type { ActionMenuProps } from '@repo/shared'
import { ActionMenu } from './ActionMenu'

function Example(props: ActionMenuProps) {
  const [action, setAction] = useState('')
  return (
    <View className="flex flex-col items-center gap-2">
      <ActionMenu
        {...props}
        onAction={(v) => {
          setAction(v)
          props.onAction?.(v)
        }}
      />
      {!!action && (
        <Text className="font-field text-field text-muted">
          Selected {props.actions.find((a) => a.value === action)?.label}
        </Text>
      )}
    </View>
  )
}
const meta: Meta<typeof ActionMenu> = {
  title: 'Menus/ActionMenu',
  component: ActionMenu,
  args: {
    label: 'Actions for Benevolent',
    actions: [
      { value: 'preview', label: 'Preview' },
      { value: 'edit', label: 'Edit' },
      { value: 'delete', label: 'Delete', destructive: true },
    ],
  },
  decorators: [
    (Story) => (
      <View className="flex-1 justify-center bg-surface px-4">
        <Story />
      </View>
    ),
  ],
  render: (props) => <Example key={props.label} {...props} />,
}
export default meta
type Story = StoryObj<typeof ActionMenu>
export const RowActions: Story = {}
export const DisabledOption: Story = {
  args: {
    actions: [
      { value: 'preview', label: 'Preview' },
      { value: 'edit', label: 'Edit', disabled: true },
    ],
  },
}
export const Disabled: Story = { args: { disabled: true } }
