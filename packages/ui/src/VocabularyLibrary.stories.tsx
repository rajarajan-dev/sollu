import type { Meta, StoryObj } from '@storybook/react-vite'
import { VocabularyWorkspace } from './AddVocabulary'
import { sampleLibrary } from '../../shared/src/vocabulary.fixture'

const meta: Meta<typeof VocabularyWorkspace> = {
  title: 'Vocabulary/Library',
  component: VocabularyWorkspace,
  parameters: { layout: 'fullscreen' },
}
export default meta
type Story = StoryObj<typeof VocabularyWorkspace>
export const Interactive: Story = { args: { samples: sampleLibrary } }
export const Empty: Story = { args: { samples: [] } }
