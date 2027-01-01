import type { Meta, StoryObj } from '@storybook/react-native'
import { VocabularyWorkspace } from './AddVocabulary'
import { sampleLibrary } from '../../shared/src/vocabulary.fixture'
import { View } from 'react-native'
const meta: Meta<typeof VocabularyWorkspace> = {
  title: 'Vocabulary/Settings',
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

function Example({ empty = false }) {
  const [store] = useState(
    () => new VocabularyClient(undefined, undefined, empty ? [] : sampleLibrary)
  )
  useEffect(() => {
    void store.dispatch({ go: 'settings' })
  }, [store])
  return <VocabularyWorkspace client={store} />
}
export const Interactive: Story = { render: () => <Example /> }
export const Empty: Story = { render: () => <Example empty /> }
