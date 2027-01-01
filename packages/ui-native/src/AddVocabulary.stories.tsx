import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-native'
import { VocabularyWorkspace } from './AddVocabulary'
import { MarkdownEditor, MarkdownPreview } from './MarkdownEditor'
import { exampleMarkdown } from '../../shared/src/editor.fixture'
import { View } from 'react-native'
const meta: Meta<typeof VocabularyWorkspace> = {
  title: 'Vocabulary/Add Vocabulary',
  component: VocabularyWorkspace,
  decorators: [
    (Story) => (
      <View className="flex-1 py-10">
        <Story />
      </View>
    ),
  ],
  parameters: { layout: 'fullscreen' },
}
export default meta
type Story = StoryObj<typeof VocabularyWorkspace>
export const Empty: Story = { args: { initial: '' } }
export const Meticulous: Story = { args: { initial: exampleMarkdown } }
export const Library: Story = {}
function Interactive() {
  const [value, setValue] = useState(exampleMarkdown)
  return <MarkdownEditor value={value} onChange={setValue} />
}
export const Editor: Story = { render: () => <Interactive /> }
export const LivePreview: Story = {
  render: () => (
    <View className="flex-1 bg-surface">
      <MarkdownPreview value={exampleMarkdown} />
    </View>
  ),
}
