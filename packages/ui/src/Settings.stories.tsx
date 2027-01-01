import type { Meta, StoryObj } from '@storybook/react-vite'
import { VocabularyWorkspace } from './AddVocabulary'
import { sampleLibrary } from '../../shared/src/vocabulary.fixture'

const meta: Meta<typeof VocabularyWorkspace> = {
  title: 'Vocabulary/Settings',
  component: VocabularyWorkspace,
  parameters: { layout: 'fullscreen' },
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
