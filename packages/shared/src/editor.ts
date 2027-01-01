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
export function identify(text: string, fallback = '') {
  let fence = '',
    word = ''
  for (const line of text.split(/\r?\n/)) {
    const marker = line.match(/^ {0,3}(\x60{3,}|~{3,})/)?.[1]
    if (fence) {
      if (marker?.startsWith(fence) && line.trim() === marker) fence = ''
      continue
    }
    if (marker) {
      fence = marker
      continue
    }
    word =
      line
        .match(/^ {0,3}#[ \t]+(.+)/)?.[1]
        ?.replace(/\s+#+\s*$/, '')
        .trim() ?? ''
    if (word) break
  }
  word ||= fallback.trim()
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
  onSave: () => void
  onApprove: () => void
  onCancel: () => void
  notice?: string
  error?: string
  dirty: boolean
  name: string
  onName: (name: string) => void
}
export type Draft = { id?: string; version?: string; filename?: string; text: string; name: string }
export const blank: Draft = { text: '', name: '' }
export type Screen = 'library' | 'add' | 'review'
export const sections = [
  { id: 'dashboard', label: 'Dashboard', disabled: true },
  { id: 'library', label: 'Vocabulary Library' },
  { id: 'add', label: 'Add Vocabulary' },
  { id: 'import', label: 'Import Files', disabled: true },
  { id: 'review', label: 'Review Queue' },
  { id: 'settings', label: 'Settings', disabled: true },
]
export function startEditor(initial?: string) {
  return {
    page: (initial === undefined ? 'library' : 'add') as Screen,
    draft: { text: initial ?? '', name: '' } as Draft,
    saved: blank,
    pending: [] as Draft[],
    published: [] as Draft[],
    notice: '',
    error: '',
  }
}
type State = ReturnType<typeof startEditor>
type Action =
  { go: Screen; draft?: Draft } | { edit: Partial<Draft> } | { commit: 'save' | 'approve' }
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
  if ('edit' in a) return { ...s, draft: { ...s.draft, ...a.edit }, notice: '', error: '' }
  const { word, filename } = identify(s.draft.text, s.draft.name)
  if (!s.draft.text.trim() || !filename || word.length > 200)
    return { ...s, error: 'Enter Markdown and a word or a # heading (up to 200 characters).' }
  const rest = s.pending.filter((d) => d !== s.saved)
  if ([...rest, ...s.published].some((d) => identify(d.text, d.name).filename === filename))
    return { ...s, error: 'This filename is already in use. Choose a different word.' }
  return a.commit === 'save'
    ? { ...s, pending: [s.draft, ...rest], saved: s.draft, notice: 'Saved for review', error: '' }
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
  return s.draft.text !== s.saved.text || s.draft.name !== s.saved.name
}
