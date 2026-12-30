import type { Meta, StoryObj } from '@storybook/react-native'
import { ScrollView, View, Text } from 'react-native'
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
    <ScrollView className="bg-background">
      <View className="flex-row flex-wrap p-4">
        {iconNames.map((name) => (
          <View key={name} className="w-1/2 flex-row items-center gap-2 py-2">
            <View className="h-12 w-12 items-center justify-center rounded-lg bg-surface">
              <Icon name={name} size={size} color={color} />
            </View>
            <Text className="font-button capitalize text-ink">{name}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  ),
}
export const Playground: Story = {
  render: (args) => (
    <View className="flex-1 items-center justify-center">
      <Icon {...args} />
    </View>
  ),
}
