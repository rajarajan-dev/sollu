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
