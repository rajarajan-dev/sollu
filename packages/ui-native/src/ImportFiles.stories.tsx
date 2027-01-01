import type { Meta, StoryObj } from '@storybook/react-native'
import { VocabularyWorkspace } from './AddVocabulary'
import { sampleLibrary } from '../../shared/src/vocabulary.fixture'
import { View } from 'react-native'
const meta: Meta<typeof VocabularyWorkspace> = {
  title: 'Vocabulary/Import Files',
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

import { useState, useEffect } from 'react'
import { VocabularyClient } from '@repo/shared/vocabulary'
function Example({ populated = false }) {
  const [store] = useState(() => new VocabularyClient(undefined, undefined, sampleLibrary))
  useEffect(() => {
    void store.dispatch({ go: 'import' }).then(() => {
      if (populated)
        void store.selectFiles(
          Array.from({ length: 48 }, (_, i) => {
            const name = ['Meticulous', 'Resilience'][i] ?? 'Example ' + i
            return { name: name.toLowerCase() + '.md', text: async () => '# ' + name }
          })
        )
    })
  }, [store, populated])
  return <VocabularyWorkspace client={store} />
}
export const Interactive: Story = { render: () => <Example /> }
export const Duplicates: Story = { render: () => <Example populated /> }
