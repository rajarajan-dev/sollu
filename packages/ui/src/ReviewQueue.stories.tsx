import type { Meta, StoryObj } from '@storybook/react-vite'
import { VocabularyWorkspace } from './AddVocabulary'
import { sampleLibrary } from '../../shared/src/vocabulary.fixture'

const meta: Meta<typeof VocabularyWorkspace> = {
  title: 'Vocabulary/Review Queue',
  component: VocabularyWorkspace,
  parameters: { layout: 'fullscreen' },
  args: { startInReview: true },
}
export default meta
type Story = StoryObj<typeof VocabularyWorkspace>
const samples = sampleLibrary.map((d) => ({ ...d, status: 'pending' as const }))
export const Interactive: Story = { args: { samples: samples.slice(0, 8) } }
export const MultiplePages: Story = { args: { samples } }
export const Empty: Story = { args: { samples: [] } }
