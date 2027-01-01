import { View, Text } from 'react-native'
import type { Meta, StoryObj } from '@storybook/react-native'
import { Button, ButtonView } from './Button'
import { variants, buttonStates } from '@repo/shared'
const meta: Meta<typeof Button> = {
  title: 'Buttons/Compact',
  component: Button,
  args: { compact: true, variant: 'ghost', children: 'Preview' },
  argTypes: { variant: { control: 'select', options: variants.filter((v) => v !== 'icon-only') } },
  decorators: [
    (Story) => (
      <View className="flex-1 items-center justify-center bg-background">
        <Story />
      </View>
    ),
  ],
}
export default meta
type Story = StoryObj<typeof Button>
export const Playground: Story = {}
export const RowActions: Story = {
  render: () => (
    <View className="flex flex-row items-center rounded-control bg-surface px-2">
      <Button compact variant="ghost">
        Preview
      </Button>
      <Button compact variant="ghost">
        Edit
      </Button>
      <Button compact variant="icon-only" icon="ellipsis" label="More actions" />
    </View>
  ),
}
export const Variants: Story = {
  render: () => (
    <View className="flex flex-col items-start gap-3">
      {variants.map((variant) =>
        variant === 'icon-only' ? (
          <Button key={variant} compact variant={variant} icon="ellipsis" label="More actions" />
        ) : (
          <Button key={variant} compact variant={variant}>
            {variant === 'destructive'
              ? 'Delete'
              : variant === 'text-link'
                ? 'View details'
                : 'Save changes'}
          </Button>
        )
      )}
    </View>
  ),
}
export const States: Story = {
  render: () => (
    <View className="flex flex-col gap-2">
      {buttonStates.map((state) => (
        <View key={state} className="flex flex-row items-center gap-3">
          <Text className="w-[80px] text-muted font-field text-field">{state}</Text>
          <ButtonView
            compact
            variant="ghost"
            previewState={state}
            disabled={state === 'disabled'}
            loading={state === 'loading'}
          >
            Preview
          </ButtonView>
          <ButtonView
            compact
            variant="icon-only"
            icon="ellipsis"
            label="More actions"
            previewState={state}
            disabled={state === 'disabled'}
            loading={state === 'loading'}
          />
        </View>
      ))}
    </View>
  ),
}
