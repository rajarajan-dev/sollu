import { View, Text } from 'react-native'
import type { Meta, StoryObj } from '@storybook/react-native'
import { BrandLockup } from './BrandLockup'
import { Card } from './Card'
export default { title: 'Surfaces/Card', component: Card } satisfies Meta<typeof Card>
type Story = StoryObj<typeof Card>
export const SignIn: Story = {
  args: { variant: 'elevated', padding: 'roomy' },
  render: (args) => (
    <View className="flex-1 justify-center bg-background px-4">
      <Card {...args}>
        <BrandLockup />
      </Card>
    </View>
  ),
}
export const VocabularyLibrary: Story = {
  args: { variant: 'outlined', padding: 'none' },
  render: (args) => (
    <View className="flex-1 justify-center bg-background px-4">
      <Card {...args}>
        <View className="p-card-pad">
          <Text className="font-button text-brand-name text-ink">Vocabulary Library</Text>
        </View>
        <View className="flex flex-row justify-between bg-background px-card-pad py-3">
          <Text className="font-button text-field-label text-muted">Word</Text>
          <Text className="font-button text-field-label text-muted">Filename</Text>
        </View>
        {['Meticulous', 'Resilience', 'Benevolent'].map((word) => (
          <View
            key={word}
            className="mx-card-pad flex flex-row justify-between border-b border-border py-4"
          >
            <Text className="font-button text-field-label text-ink">{word}</Text>
            <Text className="font-field text-field text-muted">{word.toLowerCase()}.md</Text>
          </View>
        ))}
        <View className="p-card-pad">
          <Text className="font-field text-field text-muted">1–3 of 86,420</Text>
        </View>
      </Card>
    </View>
  ),
}
