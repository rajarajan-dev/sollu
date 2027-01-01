import { editorState, startEditor, isDirty } from './editor'

type Row = { id: string; word: string; filename: string }
type Revision = Row & { version: string; markdown: string }
type Result = Row & { version: string; syncState: string }
type Action = Parameters<typeof editorState>[1]
type Snapshot = ReturnType<typeof startEditor> & {
  busy: boolean
  loading: boolean
  query: string
  pageNumber: number
  total: number
  account: string
  syncId: string
  warning: string
}
export type WorkspaceProps = { initial?: string; client?: VocabularyClient }

const size = 20
const message = (e: unknown) => (e instanceof Error ? e.message : 'Unable to complete request')

// A client belongs to one app session. Only Storybook omits the API URL.
export class VocabularyClient {
  private token = ''
  private state: Snapshot
  private listeners = new Set<() => void>()
  private sequence = 0
  private timer?: ReturnType<typeof setTimeout>
  private readonly base?: string
  constructor(base?: string, initial?: string) {
    this.base = base
    this.state = {
      ...startEditor(initial),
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
    if (this.state.page !== 'add') await this.load()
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
    this.update({ query, pageNumber: 1, loading: !!this.base && this.state.page !== 'add' })
    if (this.base && this.state.page !== 'add') this.timer = setTimeout(() => void this.load(), 250)
  }
  load = async (pageNumber = this.state.pageNumber) => {
    this.invalidate()
    const seq = this.sequence
    const { page, query } = this.state
    if (!this.base || page === 'add') return
    const review = page === 'review'
    this.update({ loading: true, error: '', pageNumber })
    try {
      const path = review ? '/review' : '/vocabulary'
      const { items, total } = await this.request<{ items: Row[]; total: number }>(
        path +
          '?count=true&page=' +
          pageNumber +
          '&pageSize=' +
          size +
          '&q=' +
          encodeURIComponent(query.trim())
      )
      if (seq !== this.sequence) return
      const rows = items.map((r) => ({ id: r.id, name: r.word, text: '', filename: r.filename }))
      this.update({ loading: false, total, ...(review ? { pending: rows } : { published: rows }) })
    } catch (e) {
      if (seq === this.sequence)
        this.update({ loading: false, error: message(e), pending: [], published: [], total: 0 })
    }
  }
  get next() {
    return this.state.pageNumber * size < this.state.total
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
          const detail = await this.request<Revision>('/review/' + draft.id)
          draft = {
            id: detail.id,
            name: detail.word,
            text: detail.markdown,
            version: detail.version,
          }
        } catch (e) {
          this.update({ busy: false, error: message(e) })
          return
        }
      }
      this.update({
        ...editorState(s, { go: action.go, draft }),
        query,
        pageNumber: 1,
        busy: false,
        loading: false,
      })
      return this.load()
    }
    if (!this.base) {
      this.update({ ...editorState(s, action), query: '' })
      return
    }
    const { id, version, text, name } = s.draft
    const approve = action.commit === 'approve'
    const content = { markdown: text, word: name }
    this.update({ busy: true, error: '', notice: '' })
    try {
      const result = await (id
        ? approve
          ? this.request<Result>(
              '/vocabulary/' + id + '/approve',
              'POST',
              isDirty(s) ? { version, ...content } : { version }
            )
          : this.request<Result>('/vocabulary/' + id, 'PUT', { ...content, version })
        : this.request<Result>('/vocabulary', 'POST', { ...content, approve }))
      const draft = { ...s.draft, id: result.id, version: result.version }
      this.update({
        ...editorState(s, approve ? { go: 'library' } : { go: 'add', draft }),
        busy: false,
        query: '',
        pageNumber: 1,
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
