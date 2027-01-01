import type { BadgeProps } from './library'

// Storybook sample data only.
const words = [
  'Meticulous',
  'Resilience',
  'Elaborate',
  'Reluctant',
  'Nevertheless',
  'Benevolent',
  'Ambiguous',
  'Diligent',
  'Empathy',
  'Fortitude',
  'Gratitude',
  'Harmony',
  'Insight',
  'Jubilant',
  'Kindred',
  'Luminous',
  'Modest',
  'Nuance',
  'Optimistic',
  'Patient',
  'Quiet',
]
const statuses: BadgeProps['status'][] = [
  'approved',
  'pending',
  'draft',
  'approved',
  'pending',
  'approved',
  'draft',
  'approved',
]
export const vocabulary = words.map((word, index) => ({
  id: word.toLowerCase(),
  word,
  filename: word.toLowerCase() + '.md',
  status: statuses[index % statuses.length],
  modified: 'Dec ' + (24 - index) + ', 2026',
}))
export type SampleWord = (typeof vocabulary)[number]

import { exampleMarkdown } from './editor.fixture'
import type { Draft } from './editor'
export const sampleLibrary: Draft[] = vocabulary.map((entry, i) => {
  const name =
    [
      'Meticulous',
      'Resilience',
      'Elaborate',
      'Nevertheless',
      'Ambiguous',
      'Benevolent',
      'Candid',
      'Diligent',
    ][i] ?? entry.word
  return {
    name,
    id: name.toLowerCase(),
    text: i === 0 ? exampleMarkdown : '# ' + name + '\n\nExample entry for **' + name + '**.',
    updatedAt: new Date(Date.UTC(2026, 11, 24 - i, 12)).toISOString(),
    status: (['approved', 'pending', 'draft'] as const)[i % 3],
    partOfSpeech: i === 1 ? 'noun' : i === 3 ? 'adverb' : 'adjective',
  }
})
