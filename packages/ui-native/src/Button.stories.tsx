import type { Meta, StoryObj } from '@storybook/react-native'
import { ButtonView } from './Button'
import { variants, buttonStates, buttonSizes, type Variant, type PreviewState } from '@repo/shared'
import { ScrollView, View, Text } from 'react-native'
const meta: Meta<typeof ButtonView> = {
  title: 'Buttons/Primary',
  component: ButtonView,
  args: { children: 'Save changes', size: 'medium' },
  argTypes: {
    size: { control: 'select', options: buttonSizes },
    variant: { control: 'select', options: variants.filter((v) => v !== 'icon-only') },
  },
  decorators: [
    (Story) => (
      <View className="flex-1 justify-center bg-background px-4">
        <Story />
      </View>
    ),
  ],
}
export default meta
type Story = StoryObj<typeof ButtonView>
export const Default: Story = { args: { children: 'Save changes' } }
export const Hover: Story = { args: { children: 'Save changes', previewState: 'hover' } }
export const Pressed: Story = { args: { children: 'Save changes', previewState: 'pressed' } }
export const Focused: Story = { args: { children: 'Save changes', previewState: 'focused' } }
export const Disabled: Story = { args: { children: 'Save changes', disabled: true } }
export const Loading: Story = { args: { children: 'Save changes', loading: true } }
export const SignIn: Story = { args: { children: 'Sign in', size: 'large', fullWidth: true } }

function sample(variant: Variant, size: (typeof buttonSizes)[number], state: PreviewState) {
  const props = {
    size,
    disabled: state === 'disabled',
    loading: state === 'loading',
    previewState: state === 'default' ? undefined : state,
  }
  return variant === 'icon-only' ? (
    <ButtonView {...props} variant="icon-only" icon="plus" label="Add" />
  ) : (
    <ButtonView {...props} variant={variant}>
      {variant === 'destructive'
        ? 'Delete'
        : variant === 'text-link'
          ? 'View details'
          : 'Save changes'}
    </ButtonView>
  )
}

export const AllVariants: Story = {
  args: { children: 'Save changes' },
  render: () => (
    <ScrollView>
      {variants.map((variant) => (
        <View key={variant} className="py-4">
          <Text className="font-button text-xl capitalize text-ink">{variant}</Text>
          <ScrollView horizontal>
            {buttonStates.map((state) => (
              <View key={state} className="items-center gap-4 p-3">
                <Text className="capitalize text-muted">{state}</Text>
                {buttonSizes.map((size) => (
                  <View key={size}>{sample(variant, size, state)}</View>
                ))}
              </View>
            ))}
          </ScrollView>
        </View>
      ))}
    </ScrollView>
  ),
}
