import { filters, info, samplePage, type Filters } from './catalog'
import { type Draft, identify, editorState, startEditor, isDirty } from './editor'

type Row = {
  version?: string
  id: string
  word: string
  filename: string
  status: 'pending' | 'approved' | 'draft'
  updatedAt: string
  partOfSpeech: string | null
}
type Revision = Row & { version: string; markdown: string }
type Result = Row & { version: string; syncState: string }
type Action = Parameters<typeof editorState>[1]
export type MarkdownFile = { name: string; size?: number | null; text: () => Promise<string> }
type Match = { id: string; version?: string; filename: string }
type Candidate = {
  name: string
  word: string
  filename: string
  markdown: string
  existing?: Match
  repeated: boolean
}
const emptyImport = () => ({
  files: [] as Candidate[],
  errors: [] as string[],
  selected: 0,
  replace: false,
  progress: '',
})
export type Activity = { id: string; word: string; status: Row['status']; at: string }
export type DashboardData = {
  lastSyncedAt: string | null
  total: number
  approved: number
  pending: number
  drafts: number
  added: Activity[]
  modified: Activity[]
}
export function dashboardDate(date: string | null) {
  return date
    ? 'Last synced ' +
        new Date(date).toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        })
    : 'No files synced yet'
}
export function elapsed(at: string, now: number) {
  const minutes = Math.floor((now - Date.parse(at)) / 60000)
  if (minutes < 1) return 'Just now'
  const [amount, unit] =
    minutes < 60
      ? ([minutes, 'minute'] as const)
      : minutes < 1440
        ? ([Math.floor(minutes / 60), 'hour'] as const)
        : ([Math.floor(minutes / 1440), 'day'] as const)
  return amount + ' ' + unit + (amount === 1 ? '' : 's') + ' ago'
}
export const metrics = [
  ['total', 'Total vocabulary'],
  ['approved', 'Approved'],
  ['pending', 'Pending review'],
  ['drafts', 'Drafts'],
] as const
export function destination(parent: string, name: string) {
  if (!/^[\p{L}\p{N}_-][\p{L}\p{M}\p{N}_ .-]{0,119}$/u.test(name) || name !== name.trim()) return ''
  return parent + '/' + name
}
export type StorageUsage = {
  parent: string
  directory: string
  files: number
  bytes: number
  folders: { name: string; files: number; bytes: number }[]
  largest: { name: string; bytes: number }[]
}
export function fileSize(bytes: number) {
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let i = 0
  while (bytes >= 1000 && i < units.length - 1) {
    bytes /= 1000
    i++
  }
  return bytes.toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ' + units[i]
}
export function usageLabel({ files, bytes }: { files: number; bytes: number }) {
  return (
    fileSize(bytes) +
    ' used  •  ' +
    files.toLocaleString('en-US') +
    (files === 1 ? ' file' : ' files')
  )
}
export type Backup = {
  id: string
  createdAt: string
  automatic: boolean
  files: number
  bytes: number
}
export function backupLabel(b: Backup) {
  return (
    new Date(b.createdAt).toLocaleString() +
    ' · ' +
    usageLabel(b) +
    (b.automatic ? ' · Before restore' : '')
  )
}
export const restoreWarning =
  'This replaces the vocabulary library, drafts, revision history and Markdown files with the selected snapshot. Sollu will back up your current workspace first and switch to a new folder. The original folder will stay intact. Pause direct file edits until finished.'
type Snapshot = ReturnType<typeof startEditor> & {
  backups: Backup[]
  backupNotice?: string
  backupError?: string
  operation?: 'backup' | 'restore'
  storage?: StorageUsage
  migrationError?: string
  dashboard?: DashboardData
  batch: ReturnType<typeof emptyImport>
  checked: Draft[]
  reviewError: string
  filters: Filters
  preview?: { draft: Draft; source: boolean }
  origin: 'library' | 'review'
  busy: boolean
  loading: boolean
  query: string
  pageNumber: number
  total: number
  account: string
  syncId: string
  warning: string
}
export type WorkspaceProps = {
  startInReview?: boolean
  samples?: Draft[]
  initial?: string
  client?: VocabularyClient
}

const message = (e: unknown) => (e instanceof Error ? e.message : 'Unable to complete request')

// A client belongs to one app session. Only Storybook omits the API URL.
export class VocabularyClient {
  private token = ''
  private state: Snapshot
  private listeners = new Set<() => void>()
  private sequence = 0
  private timer?: ReturnType<typeof setTimeout>
  private readonly base?: string
  constructor(base?: string, initial?: string, samples: Draft[] = [], startInReview = false) {
    this.base = base
    this.state = {
      ...startEditor(initial),
      dashboard: undefined,
      backups: [],
      storage: undefined,
      migrationError: undefined,
      ...(base && initial === undefined ? { page: 'dashboard' as const } : {}),
      batch: emptyImport(),
      ...(startInReview ? { page: 'review' as const } : {}),
      checked: [],
      reviewError: '',
      filters,
      origin: 'library',
      preview: undefined,
      pending: samples.filter((d) => d.status !== 'approved'),
      published: samples.filter((d) => d.status === 'approved'),
      busy: false,
      loading: false,
      query: '',
      pageNumber: 1,
      total: 0,
      account: '',
      syncId: '',
      warning: '',
    }
  }
  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }
  snapshot = () => this.state
  account = () => this.state.account
  private update(change: Partial<Snapshot>) {
    this.state = { ...this.state, ...change }
    this.listeners.forEach((fn) => fn())
  }
  private async request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
    const token = this.token
    const controller = new AbortController()
    const migrating = path.startsWith('/admin/settings/') && method === 'POST'
    const timeout = setTimeout(() => controller.abort(), migrating ? 1800000 : 30000)
    try {
      const response = await fetch(this.base!.replace(/\/+$/, '') + path, {
        method,
        signal: controller.signal,
        headers: {
          ...(body ? { 'Content-Type': 'application/json' } : {}),
          ...(this.token ? { Authorization: 'Bearer ' + this.token } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      }).catch(() => {
        throw new Error('Cannot reach Sollu. Check the API address and connection.')
      })
      if (response.status === 204) return undefined as T
      if (response.status === 401 && token && token === this.token) {
        this.token = ''
        this.update({ account: '' })
        throw new Error('Session expired. Please retry after signing in.')
      }
      const data = await response.json().catch(() => {
        throw new Error('Unexpected API response. Check the server address.')
      })
      if (response.status === 409 && data.error === 'Reload the latest revision before saving')
        throw new Error(
          'This draft changed elsewhere. Copy your edits, then reopen it from the Vocabulary Library.'
        )
      if (!response.ok) throw new Error(data.error || 'Request failed (' + response.status + ')')
      return data as T
    } finally {
      clearTimeout(timeout)
    }
  }
  async login(email: string, password: string) {
    if (!email.trim() || !password) throw new Error('Enter your email address and password.')
    if (!this.base) throw new Error('Configure the Sollu API URL.')
    const session = await this.request<{ token: string }>('/auth/login', 'POST', {
      email: email.trim(),
      password,
    })
    if (!session.token) throw new Error('Missing admin session.')
    this.token = session.token
    this.update({
      account: email.trim(),
      error: '',
      notice:
        this.state.page === 'add'
          ? 'Signed back in. Your work is still here. Please retry the action.'
          : '',
    })
    if (this.state.page !== 'import' && this.state.page !== 'add') await this.load()
  }
  logout = async () => {
    if (this.state.busy) return
    this.invalidate()
    this.update({ busy: true })
    try {
      await this.request<void>('/auth/logout', 'POST')
      this.token = ''
      this.update(new VocabularyClient(this.base).snapshot())
    } catch (e) {
      this.update({ error: message(e), busy: false, loading: false })
    }
  }
  private invalidate() {
    clearTimeout(this.timer)
    this.sequence++
  }
  search = (query: string) => {
    if (this.state.busy) return
    if (this.state.page === 'dashboard' || this.state.page === 'settings') {
      this.update({ query })
      return
    }
    this.invalidate()
    this.update({
      query,
      checked: [],
      reviewError: '',
      notice: '',
      pageNumber: 1,
      loading: !!this.base && this.state.page !== 'import' && this.state.page !== 'add',
    })
    if (this.base && this.state.page !== 'import' && this.state.page !== 'add')
      this.timer = setTimeout(() => void this.load(), 250)
  }
  filter = (patch: Partial<Filters>) => {
    if (this.state.busy) return
    this.update({ filters: { ...this.state.filters, ...patch } })
    return this.load(1)
  }
  load = async (pageNumber = this.state.pageNumber): Promise<void> => {
    this.invalidate()
    const seq = this.sequence
    const { page, query } = this.state
    if (page === 'import' || page === 'add' || this.state.busy) return
    if (!this.base) {
      this.update({ pageNumber })
      return
    }
    const review = page === 'review'
    this.update({ loading: true, error: '', pageNumber })
    try {
      if (page === 'settings') {
        const [storage, backups] = await Promise.all([
          this.request<StorageUsage>('/admin/settings/storage'),
          this.request<Backup[]>('/admin/settings/backups'),
        ])
        if (seq === this.sequence)
          this.update({ storage, backups, migrationError: '', loading: false })
        return
      }
      if (page === 'dashboard') {
        const dashboard = await this.request<DashboardData>('/admin/dashboard')
        if (seq === this.sequence) this.update({ dashboard, loading: false })
        return
      }
      const path = review ? '/review' : '/admin/vocabulary'
      const f = this.state.filters
      const params = {
        page: String(pageNumber),
        pageSize: String(f.pageSize),
        count: 'true',
        q: query.trim(),
        initial: f.letter === 'All' ? '' : f.letter,
        partOfSpeech: f.part,
        status: review ? '' : f.status,
        sort: 'modified',
        direction: f.direction,
      }
      const { items, total } = await this.request<{ items: Row[]; total: number }>(
        path +
          '?' +
          Object.entries(params)
            .map(([key, value]) => key + '=' + encodeURIComponent(value))
            .join('&')
      )
      if (seq !== this.sequence) return
      if (pageNumber > 1 && !items.length)
        return await this.load(Math.max(1, Math.ceil(total / f.pageSize)))
      const rows = items.map((r) => ({
        id: r.id,
        version: r.version,
        name: r.word,
        text: '',
        filename: r.filename,
        status: r.status,
        updatedAt: r.updatedAt,
        partOfSpeech: r.partOfSpeech ?? '',
      }))
      this.update({ loading: false, total, ...(review ? { pending: rows } : { published: rows }) })
    } catch (e) {
      if (seq === this.sequence)
        this.update({ loading: false, error: message(e), pending: [], published: [], total: 0 })
    }
  }
  saveBackup = async (restore?: Backup) => {
    const data = this.storageData()
    if (!data || this.state.busy || this.state.loading || this.state.page !== 'settings')
      return false
    this.update({
      busy: true,
      operation: restore ? 'restore' : 'backup',
      backupNotice: '',
      backupError: '',
      notice: '',
    })
    try {
      if (this.base) {
        await this.request(
          '/admin/settings/backups' + (restore ? '/' + restore.id + '/restore' : ''),
          'POST',
          { source: data.directory }
        )
      } else {
        const createdAt = new Date().toISOString()
        this.update({
          backups: [
            {
              id: createdAt,
              createdAt,
              automatic: !!restore,
              files: data.files,
              bytes: data.bytes,
            },
            ...this.state.backups,
          ],
          storage: restore
            ? {
                ...data,
                directory: data.parent + '/Restored-' + Date.now(),
                files: restore.files,
                bytes: restore.bytes,
              }
            : data,
        })
      }
      this.update({
        busy: false,
        operation: undefined,
        checked: [],
        backupNotice: restore
          ? 'Workspace restored. Your previous workspace is saved in backup history.'
          : 'Backup created.',
      })
      if (this.base) await this.load()
      return true
    } catch (e) {
      this.update({ busy: false, operation: undefined, backupError: message(e) })
      return false
    }
  }
  changeFolder = async (folder: string) => {
    const data = this.storageData()
    if (!data || this.state.busy || this.state.loading || this.state.page !== 'settings')
      return false
    const directory = destination(data.parent, folder)
    if (!directory || directory === data.directory) return false
    this.update({ busy: true, migrationError: '', notice: '' })
    try {
      const result = this.base
        ? await this.request<{ directory: string; parent: string }>(
            '/admin/settings/storage',
            'POST',
            { source: data.directory, parent: data.parent, folder }
          )
        : { directory, parent: data.parent }
      this.update({
        storage: { ...data, ...result },
        busy: false,
        notice: 'Storage folder changed. Original files were kept in ' + data.directory,
      })
      if (this.base) await this.load()
      return true
    } catch (e) {
      this.update({ busy: false, migrationError: message(e) })
      return false
    }
  }
  storageData(): StorageUsage | undefined {
    if (this.base || this.state.storage) return this.state.storage
    const full = this.state.published.length + this.state.pending.length > 0
    return {
      directory: '~/Documents/Sollu',
      parent: '~/Documents',
      files: full ? 86420 : 0,
      bytes: full ? 1420000000 : 0,
      folders: full
        ? [
            { name: 'M', files: 44200, bytes: 780000000 },
            { name: 'R', files: 42220, bytes: 640000000 },
          ]
        : [],
      largest: full
        ? [
            { name: 'M/meticulous.md', bytes: 86500 },
            { name: 'R/resilience.md', bytes: 72200 },
          ]
        : [],
    }
  }
  dashboardData(): DashboardData | undefined {
    const s = this.state
    if (this.base) return s.dashboard
    const rows = Array.from(
      new Map([...s.published, ...s.pending].map((d) => [info(d).id, d])).values()
    )
    const activity = rows
      .map((d) => ({
        id: info(d).id,
        word: d.name,
        status: d.status ?? 'pending',
        at: d.updatedAt ?? new Date().toISOString(),
      }))
      .sort((a, b) => b.at.localeCompare(a.at))
    return {
      lastSyncedAt: activity[0]?.at ?? null,
      total: rows.length,
      approved: rows.filter((d) => d.status === 'approved').length,
      pending: rows.filter((d) => d.status === 'pending').length,
      drafts: rows.filter((d) => d.status === 'draft').length,
      added: activity.slice(0, 6),
      modified: activity.slice(3, 9),
    }
  }
  queue() {
    const s = this.state
    return this.base
      ? { rows: s.pending, total: s.total }
      : samplePage(
          s.pending.filter((d) => d.status === 'pending'),
          s.filters,
          s.query,
          s.pageNumber
        )
  }
  selectFiles = async (files: MarkdownFile[]) => {
    if (this.state.busy || this.state.page !== 'import' || !files.length) return
    const batch = emptyImport()
    batch.selected = files.length
    this.update({
      busy: true,
      error: '',
      notice: '',
      batch: { ...emptyImport(), progress: 'Checking files…' },
    })
    try {
      const seen = new Set<string>()
      for (const file of files) {
        try {
          if (!/\.md$/i.test(file.name)) throw new Error('Choose a .md file')
          if ((file.size ?? 0) > 2097152) throw new Error('Larger than 2 MiB')
          const markdown = (await file.text()).replace(/^﻿/, '')
          if (!markdown.trim() || markdown.includes('\0'))
            throw new Error('Empty or invalid Markdown')
          const { word, filename } = identify(markdown, file.name.slice(0, -3))
          if (!filename || word.length > 200) throw new Error('Invalid word name')
          batch.files.push({
            name: file.name,
            word,
            filename,
            markdown,
            repeated: seen.has(filename),
          })
          seen.add(filename)
        } catch (e) {
          batch.errors.push(file.name + ' — ' + message(e))
        }
      }
      const names = [...seen]
      const matches = new Map<string, Match>()
      for (let i = 0; i < names.length; i += 500) {
        const found = this.base
          ? await this.request<Match[]>('/vocabulary/import/check', 'POST', {
              filenames: names.slice(i, i + 500),
            })
          : [...this.state.pending, ...this.state.published].map(info)
        for (const m of found) if (!matches.has(m.filename)) matches.set(m.filename, m)
      }
      for (const f of batch.files) f.existing = matches.get(f.filename)
      this.update({ batch, busy: false })
    } catch (e) {
      this.update({ busy: false, batch: emptyImport(), error: message(e) })
    }
  }
  setReplace = (replace: boolean) => {
    if (!this.state.busy) this.update({ batch: { ...this.state.batch, replace } })
  }
  importPlan = () => {
    const { files, replace } = this.state.batch
    return {
      duplicates: files.filter((f) => f.repeated || f.existing),
      ready: files.filter((f) => !f.repeated && (replace || !f.existing)),
    }
  }
  importSummary = () => {
    const { batch } = this.state
    const { duplicates, ready } = this.importPlan()
    const plural = (n: number, label: string) => n + ' ' + label + (n === 1 ? '' : 's')
    return {
      selected: plural(batch.selected, 'file') + ' selected',
      duplicateCount: plural(duplicates.length, 'duplicate') + ' found',
      names: duplicates.map((f) => f.name).join('  •  '),
      repeated: duplicates.some((f) => f.repeated),
      action: 'Import ' + plural(ready.length, 'file'),
      disabled: !ready.length || this.state.busy,
    }
  }
  importFiles = async () => {
    const { batch, page, busy } = this.state
    const { ready } = this.importPlan()
    if (busy || page !== 'import' || !ready.length) return
    this.update({ busy: true, error: '', notice: '' })
    const errors = [...batch.errors]
    let count = 0
    for (const [index, f] of ready.entries()) {
      this.update({
        batch: { ...batch, progress: 'Importing ' + (index + 1) + ' of ' + ready.length + '…' },
      })
      try {
        if (this.base) {
          const result = await this.request<Result>(
            '/vocabulary/' + (f.existing ? f.existing.id + '/' : '') + 'import',
            'POST',
            { markdown: f.markdown, word: f.word, version: f.existing?.version }
          )
          if (result.syncState !== 'synced') {
            this.syncStatus(result.id, result.syncState)
            errors.push(f.name + ' — Check file sync')
          }
        } else {
          const draft: Draft = {
            name: f.word,
            text: f.markdown,
            id: f.existing?.id ?? f.filename,
            status: 'pending',
            updatedAt: new Date().toISOString(),
          }
          this.update({
            pending: [draft, ...this.state.pending.filter((d) => info(d).filename !== f.filename)],
          })
        }
        count++
      } catch (e) {
        errors.push(f.name + ' — ' + message(e))
        if (this.base && !this.token) break
      }
    }
    this.update({
      busy: false,
      batch: { ...emptyImport(), errors },
      notice: count + ' of ' + ready.length + ' imported for review.',
    })
  }
  toggleReview = (row: Draft, checked: boolean) => {
    if (this.state.busy || this.state.loading) return
    const rest = this.state.checked.filter((d) => info(d).id !== info(row).id)
    this.update({ checked: checked ? [...rest, row] : rest })
  }
  reviewDetail = async (row: Draft) => {
    const detail = await this.detail(row)
    if (detail.version !== row.version)
      throw new Error('This entry has changed. Refresh the queue before reviewing it.')
    return detail
  }
  approveReview = async (single?: Draft) => {
    const s = this.state
    const entries = single ? [single] : s.checked
    if (s.page !== 'review' || s.busy || s.loading || !entries.length) return
    this.update({ busy: true, notice: '', reviewError: '', error: '' })
    const approved = new Set<string>()
    const failures: string[] = []
    const syncIssues: string[] = []
    for (const entry of entries) {
      const { id, word } = info(entry)
      try {
        if (this.base) {
          if (!entry.id || !entry.version) throw new Error('Refresh the queue first.')
          const result = await this.request<Result>(
            '/vocabulary/' + entry.id + '/approve',
            'POST',
            { version: entry.version }
          )
          if (result.syncState !== 'synced') {
            this.syncStatus(id, result.syncState)
            syncIssues.push(word)
          }
        }
        approved.add(id)
      } catch (e) {
        failures.push(word + ' — ' + message(e))
        if (!this.token) break
      }
    }
    const pending = s.pending.filter((d) => !approved.has(info(d).id))
    const published = this.base
      ? s.published
      : [
          ...s.pending
            .filter((d) => approved.has(info(d).id))
            .map((d) => ({ ...d, status: 'approved' as const })),
          ...s.published,
        ]
    const count = approved.size
    this.update({
      busy: false,
      pending,
      published,
      checked: single ? s.checked.filter((d) => info(d).id !== info(single).id) : [],
      notice: count ? (count === 1 ? '1 entry approved' : count + ' entries approved') : '',
      reviewError: [
        ...failures,
        ...(syncIssues.length ? ['Check file sync for ' + syncIssues.join(', ')] : []),
      ].join(' • '),
    })
    if (this.base && this.token) await this.load()
    if (!this.base) {
      const last = Math.max(1, Math.ceil(this.queue().total / s.filters.pageSize))
      if (s.pageNumber > last) this.update({ pageNumber: last })
    }
  }
  closePreview = () => this.update({ preview: undefined })
  private async detail(draft: Draft): Promise<Draft> {
    if (!this.base || !draft.id) return draft
    const r = await this.request<Revision>(
      (draft.status === 'draft'
        ? '/admin/drafts/'
        : draft.status === 'approved'
          ? '/vocabulary/'
          : '/review/') + draft.id
    )
    return {
      id: r.id,
      name: r.word,
      text: r.markdown,
      version: r.version,
      status: r.status,
      partOfSpeech: r.partOfSpeech ?? '',
    }
  }
  open = async (draft: Draft, mode: 'preview' | 'source' | 'edit') => {
    if (this.state.busy) return
    if (mode === 'edit') return this.dispatch({ go: 'add', draft })
    this.update({ busy: true, error: '' })
    try {
      this.update({ preview: { draft: await this.detail(draft), source: mode === 'source' } })
    } catch (e) {
      this.update({ error: message(e) })
    } finally {
      this.update({ busy: false })
    }
  }
  dispatch = async (action: Action, query = '') => {
    const s = this.state
    if (s.busy) return
    if ('edit' in action) {
      this.update(editorState(s, action))
      return
    }
    if ('go' in action) {
      this.invalidate()
      let draft = action.draft
      if (this.base && draft?.id) {
        this.update({ busy: true, error: '' })
        try {
          draft = await this.detail(draft)
        } catch (e) {
          this.update({ busy: false, error: message(e) })
          return
        }
      }
      this.update({
        ...editorState(s, { go: action.go, draft }),
        migrationError: '',
        preview: undefined,
        checked: [],
        reviewError: '',
        batch: emptyImport(),
        origin:
          action.go === 'settings' || action.go === 'dashboard' || action.go === 'import'
            ? 'library'
            : action.go === 'add'
              ? s.page === 'review'
                ? 'review'
                : 'library'
              : action.go,
        ...(draft || (s.page === 'add' && action.go === s.origin && !query)
          ? {}
          : { query, pageNumber: 1, filters: { ...filters, pageSize: s.filters.pageSize } }),
        busy: false,
        loading: false,
      })
      return this.load()
    }
    if (!s.draft.name.trim()) {
      this.update({ error: 'Enter a word name or a Markdown heading.' })
      return
    }
    if (!this.base) {
      const next = editorState(
        { ...s, published: s.published.filter((d) => d !== s.saved) },
        action
      )
      if (next.error) {
        this.update({ error: next.error })
        return
      }
      const updated: Draft = {
        ...s.draft,
        status:
          action.commit === 'approve'
            ? 'approved'
            : action.commit === 'draft'
              ? 'draft'
              : 'pending',
        updatedAt: new Date().toISOString(),
      }
      const replace = (d: Draft) => (d === s.draft ? updated : d)
      this.update({
        ...next,
        pending: next.pending.map(replace),
        published: next.published.map(replace),
        draft: replace(next.draft),
        saved: replace(next.saved),
        query: '',
        filters,
        pageNumber: 1,
        origin: 'review',
      })
      return
    }
    const { id, version, text, name } = s.draft
    const approve = action.commit === 'approve'
    const content = {
      draft: action.commit === 'draft',
      markdown: text,
      word: name,
      partOfSpeech: s.draft.partOfSpeech || null,
    }
    this.update({ busy: true, error: '', notice: '' })
    try {
      const result = await (id
        ? approve
          ? this.request<Result>(
              '/vocabulary/' + id + '/approve',
              'POST',
              isDirty(s) || s.draft.status === 'approved' ? { version, ...content } : { version }
            )
          : this.request<Result>('/vocabulary/' + id, 'PUT', { ...content, version })
        : this.request<Result>('/vocabulary', 'POST', { ...content, approve }))
      const draft: Draft = {
        ...s.draft,
        status: result.status,
        id: result.id,
        version: result.version,
      }
      this.update({
        ...editorState(s, approve ? { go: 'library' } : { go: 'add', draft }),
        busy: false,
        query: '',
        pageNumber: 1,
        origin: approve || action.commit === 'draft' ? 'library' : 'review',
        filters: { ...filters, pageSize: s.filters.pageSize },
        notice: approve
          ? result.word + ' approved'
          : action.commit === 'draft'
            ? 'Draft saved'
            : 'Saved for review',
      })
      this.syncStatus(result.id, result.syncState)
      if (approve) await this.load()
    } catch (e) {
      this.update({ busy: false, error: message(e) })
    }
  }
  private syncStatus(id: string, status: string) {
    if (status === 'synced') {
      if (this.state.syncId === id) this.update({ syncId: '', warning: '' })
    } else
      this.update({ syncId: id, warning: 'Database saved. Markdown file status: ' + status + '.' })
  }
  retrySync = async () => {
    const id = this.state.syncId
    if (!id || this.state.busy) return
    this.update({ busy: true })
    try {
      const r = await this.request<{ syncState: string }>('/vocabulary/' + id + '/sync', 'POST')
      this.syncStatus(id, r.syncState)
    } catch (e) {
      this.update({ warning: message(e) })
    } finally {
      this.update({ busy: false })
    }
  }
}
