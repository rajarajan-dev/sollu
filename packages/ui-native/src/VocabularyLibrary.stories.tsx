import type { Meta, StoryObj } from '@storybook/react-native'
import { VocabularyWorkspace } from './AddVocabulary'
import { sampleLibrary } from '../../shared/src/vocabulary.fixture'
import { View } from 'react-native'
const meta: Meta<typeof VocabularyWorkspace> = {
  title: 'Vocabulary/Library',
  component: VocabularyWorkspace,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <View className="flex-1 py-10">
        <Story />
      </View>
    ),
  ],
}
export default meta
type Story = StoryObj<typeof VocabularyWorkspace>
export const Interactive: Story = { args: { samples: sampleLibrary } }
export const Empty: Story = { args: { samples: [] } }
