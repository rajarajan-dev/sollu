import { filters, info, samplePage, type Filters } from './catalog'
import { type Draft, identify, editorState, startEditor, isDirty } from './editor'

type Row = {
  version?: string
  id: string
  word: string
  filename: string
  status: 'pending' | 'approved'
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
type Snapshot = ReturnType<typeof startEditor> & {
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
    const timeout = setTimeout(() => controller.abort(), 30000)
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
          'This draft changed elsewhere. Copy your edits, then reopen it from the Review Queue.'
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
      (draft.status === 'approved' ? '/vocabulary/' : '/review/') + draft.id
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
        preview: undefined,
        checked: [],
        reviewError: '',
        batch: emptyImport(),
        origin:
          action.go === 'import'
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
        status: action.commit === 'approve' ? 'approved' : 'pending',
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
    const content = { markdown: text, word: name, partOfSpeech: s.draft.partOfSpeech || null }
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
      const draft: Draft = { ...s.draft, status: 'pending', id: result.id, version: result.version }
      this.update({
        ...editorState(s, approve ? { go: 'library' } : { go: 'add', draft }),
        busy: false,
        query: '',
        pageNumber: 1,
        origin: approve ? 'library' : 'review',
        filters: { ...filters, pageSize: s.filters.pageSize },
        notice: approve ? result.word + ' approved' : 'Saved for review',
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
