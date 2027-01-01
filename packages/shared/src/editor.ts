import { lexer, type Token, type MarkedToken } from 'marked'
export function blocks(text: string) {
  return lexer(text.replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, ''), { gfm: true })
}
export type { Token, MarkedToken }
export function safeUrl(url: string) {
  return /^https?:\/\//i.test(url) ? url : undefined
}
export const tools = [
  ['B', 'Bold', '**', '**'],
  ['I', 'Italic', '*', '*'],
  ['S', 'Strikethrough', '~~', '~~'],
  ['H1', 'Heading 1', '# ', ''],
  ['H2', 'Heading 2', '## ', ''],
  ['H3', 'Heading 3', '### ', ''],
  ['List', 'Bullet list', '- ', ''],
  ['1.', 'Numbered list', '1. ', ''],
  ['Quote', 'Block quote', '> ', ''],
  ['Link', 'Link', '[', '](https://)'],
  ['Image', 'Image', '![', '](https://)'],
  ['Table', 'Table', '| Form | Word |\n| --- | --- |\n| ', ' | Value |'],
  ['</>', 'Code', '`', '`'],
] as const
export type Tool = (typeof tools)[number]
export type Range = { start: number; end: number }
export function format(text: string, { start, end }: Range, tool: Tool) {
  const [name, label, left, right] = tool
  const before = text.slice(0, start),
    after = text.slice(end)
  const selection = text.slice(start, end) || label
  if (!right) {
    const line = before.lastIndexOf('\n') + 1
    const stop = text.indexOf('\n', Math.max(start, end - 1))
    const tail = stop < 0 ? text.length : stop
    const content = text.slice(line, tail) || label
    const formatted = content
      .split('\n')
      .map(
        (s, i) =>
          (name === '1.' ? i + 1 + '. ' : left) + s.replace(/^ *(?:#{1,6}|>|[-*+]|\d+\.) +/, '')
      )
      .join('\n')
    return {
      text: text.slice(0, line) + formatted + text.slice(tail),
      start: line + left.length,
      end: line + formatted.length,
    }
  }
  const prefix = name === 'Table' && before && !before.endsWith('\n') ? '\n' + left : left
  const offset = start + prefix.length
  return {
    text: before + prefix + selection + right + (name === 'Table' ? '\n' : '') + after,
    start: offset,
    end: offset + selection.length,
  }
}
// Use the same first top-level heading as the API, skipping fenced examples.
function titleLine(text: string) {
  let fence = ''
  let empty: { start: number; end: number; word: string } | undefined
  for (const match of text.matchAll(/[^\r\n]+/g)) {
    const line = match[0]
    const marker = line.match(/^ {0,3}(\x60{3,}|~{3,})/)?.[1]
    if (fence) {
      if (marker?.startsWith(fence) && line.trim() === marker) fence = ''
      continue
    }
    if (marker) {
      fence = marker
      continue
    }
    const prefix = line.match(/^ {0,3}#[ \t]+/)?.[0]
    if (!prefix) continue
    const word = line
      .slice(prefix.length)
      .replace(/\s+#+\s*$/, '')
      .trim()
    const start = match.index + prefix.length
    const heading = { start, end: start + word.length, word }
    if (word) return heading
    empty ??= heading
  }
  return empty
}
export function identify(text: string, fallback = '') {
  const word = titleLine(text)?.word || fallback.trim()
  const slug = word
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')
  return { word, filename: slug ? slug + '.md' : '' }
}
export type EditorProps = { readOnly?: boolean; value: string; onChange: (text: string) => void }
export type AddProps = EditorProps & {
  busy?: boolean
  onDraft?: () => void
  onSave: () => void
  onApprove: () => void
  onCancel: () => void
  notice?: string
  error?: string
  dirty: boolean
  name: string
  part?: string
  onPart?: (value: string) => void
  onName: (name: string) => void
}
export type Draft = {
  titleRange?: Range
  status?: 'approved' | 'pending' | 'draft'
  updatedAt?: string
  partOfSpeech?: string
  id?: string
  version?: string
  filename?: string
  text: string
  name: string
}
export const blank: Draft = { text: '', name: '' }
export type Screen = 'library' | 'add' | 'review' | 'import' | 'dashboard' | 'settings'
export const sections = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'library', label: 'Vocabulary Library' },
  { id: 'add', label: 'Add Vocabulary' },
  { id: 'import', label: 'Import Files' },
  { id: 'review', label: 'Review Queue' },
  { id: 'settings', label: 'Settings' },
]
export function startEditor(initial?: string) {
  return {
    page: (initial === undefined ? 'library' : 'add') as Screen,
    draft: { text: initial ?? '', name: identify(initial ?? '').word } as Draft,
    saved: blank,
    pending: [] as Draft[],
    published: [] as Draft[],
    notice: '',
    error: '',
  }
}
type State = ReturnType<typeof startEditor>
type Action =
  | { go: Screen; draft?: Draft }
  | { edit: Partial<Draft> }
  | { commit: 'save' | 'approve' | 'draft' }
export function editorState(s: State, a: Action): State {
  if ('go' in a)
    return {
      ...s,
      page: a.go,
      draft: a.draft ?? blank,
      saved: a.draft ?? blank,
      error: '',
      notice: '',
    }
  if ('edit' in a) {
    const draft = { ...s.draft, ...a.edit }
    if (a.edit.text !== undefined) {
      delete draft.titleRange
      const title = titleLine(draft.text)
      if (title) draft.name = title.word
    } else if (a.edit.name !== undefined) {
      draft.name = draft.name.replace(/[\r\n]+/g, ' ')
      // Keep the insertion point while the name is empty, even with later H1s.
      const heading = draft.titleRange ?? titleLine(draft.text)
      if (heading) {
        draft.titleRange = { start: heading.start, end: heading.start + draft.name.trim().length }
        draft.text =
          draft.text.slice(0, heading.start) + draft.name.trim() + draft.text.slice(heading.end)
      }
    }
    return { ...s, draft, notice: '', error: '' }
  }
  const { word, filename } = identify(s.draft.text, s.draft.name)
  if (!s.draft.text.trim() || !filename || word.length > 200)
    return { ...s, error: 'Enter Markdown and a word or a # heading (up to 200 characters).' }
  const rest = s.pending.filter((d) => d !== s.saved)
  if ([...rest, ...s.published].some((d) => identify(d.text, d.name).filename === filename))
    return { ...s, error: 'This filename is already in use. Choose a different word.' }
  return a.commit !== 'approve'
    ? {
        ...s,
        pending: [s.draft, ...rest],
        saved: s.draft,
        notice: a.commit === 'draft' ? 'Draft saved' : 'Saved for review',
        error: '',
      }
    : {
        ...s,
        pending: rest,
        published: [s.draft, ...s.published],
        page: 'library',
        draft: blank,
        saved: blank,
        notice: word + ' approved',
        error: '',
      }
}
export function isDirty(s: State) {
  return (
    s.draft.partOfSpeech !== s.saved.partOfSpeech ||
    s.draft.text !== s.saved.text ||
    s.draft.name !== s.saved.name
  )
}
