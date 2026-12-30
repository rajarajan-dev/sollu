import type { Meta, StoryObj } from '@storybook/react-vite'
import { BrandLockup } from './BrandLockup'
import { Card } from './Card'
export default { title: 'Surfaces/Card', component: Card } satisfies Meta<typeof Card>
type Story = StoryObj<typeof Card>
export const SignIn: Story = {
  args: { variant: 'elevated', padding: 'roomy' },
  render: (args) => (
    <div className="w-[min(90vw,480px)]">
      <Card {...args}>
        <BrandLockup />
      </Card>
    </div>
  ),
}
export const VocabularyLibrary: Story = {
  args: { variant: 'outlined', padding: 'none' },
  render: (args) => (
    <div className="w-[min(90vw,720px)]">
      <Card {...args}>
        <div className="p-card-pad">
          <span className="font-button font-action text-brand-name text-ink">
            Vocabulary Library
          </span>
        </div>
        <div className="flex flex-row justify-between bg-background px-card-pad py-3">
          <span className="font-button font-action text-field-label text-muted">Word</span>
          <span className="font-button font-action text-field-label text-muted">Filename</span>
        </div>
        {['Meticulous', 'Resilience', 'Benevolent'].map((word) => (
          <div
            key={word}
            className="mx-card-pad flex flex-row justify-between border-b border-border py-4"
          >
            <span className="font-button font-action text-field-label text-ink">{word}</span>
            <span className="font-field text-field text-muted">{word.toLowerCase()}.md</span>
          </div>
        ))}
        <div className="p-card-pad">
          <span className="font-field text-field text-muted">1–3 of 86,420</span>
        </div>
      </Card>
    </div>
  ),
}
