import { identify, type Draft } from './editor'
export const filters = {
  letter: 'All',
  part: '',
  status: '',
  direction: 'desc' as 'asc' | 'desc',
  pageSize: 8,
}
export type Filters = typeof filters
export const parts = [
  'Noun',
  'Verb',
  'Adjective',
  'Adverb',
  'Pronoun',
  'Preposition',
  'Conjunction',
  'Interjection',
  'Determiner',
  'Article',
].map((label) => ({ label, value: label.toLowerCase() }))
export const partOptions = [{ label: 'Part of speech', value: '' }, ...parts]
export const statuses = [
  { label: 'All statuses', value: '' },
  { label: 'Approved', value: 'approved' },
  { label: 'Pending', value: 'pending' },
]
export function info(d: Draft) {
  const { word, filename } = d.filename
    ? { word: d.name, filename: d.filename }
    : identify(d.text, d.name)
  return {
    word,
    filename,
    id: d.id || filename,
    modified: d.updatedAt
      ? new Date(d.updatedAt).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : 'Today',
  }
}
export type LibraryProps = {
  rows: Draft[]
  query: string
  filters: Filters
  total: number
  page: number
  review: boolean
  demo: boolean
  loading?: boolean
  error?: string
  busy?: boolean
  onChange: (change: Partial<Filters>) => void
  onSearch: (query: string) => void
  onPage: (page: number) => void
  open: (row: Draft, mode: 'preview' | 'edit' | 'source') => void
}
export function samplePage(data: Draft[], f: Filters, query: string, page: number) {
  const rows = data
    .filter((d) => {
      const { word } = info(d)
      return (
        (!f.status || d.status === f.status) &&
        (!f.part || d.partOfSpeech === f.part) &&
        (f.letter === 'All' || word.toUpperCase().startsWith(f.letter)) &&
        (word + ' ' + d.text).toLowerCase().includes(query.trim().toLowerCase())
      )
    })
    .sort(
      (a, b) =>
        (a.updatedAt ?? '').localeCompare(b.updatedAt ?? '') * (f.direction === 'asc' ? 1 : -1)
    )
  return { rows: rows.slice((page - 1) * f.pageSize, page * f.pageSize), total: rows.length }
}
