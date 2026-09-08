const apiBaseUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1'

interface ApiResponse<T> {
  data: T
  meta?: Record<string, unknown>
}

export interface DashboardMetrics {
  words: number
  users: number
  reviewQueue: number
}

export interface WordSummary {
  id: string
  word: string
  slug: string
  status: string
}

export interface WordGrammar {
  partOfSpeech: string | null
  countability: string | null
  usage: string | null
  transitivity: string | null
  verbForms: {
    baseForm: string | null
    thirdPersonSingular: string | null
    presentParticiple: string | null
    pastTense: string | null
    pastParticiple: string | null
  }
}

export interface WordDetails extends WordSummary {
  meanings: Array<{
    id: string
    definition: string | null
    simpleExplanation: string | null
    grammar: WordGrammar
  }>
}

export interface WordPage {
  data: WordSummary[]
  meta: { letter: string; page: number; limit: number; total: number; totalPages: number }
}

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`)
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`)
  }
  const payload = (await response.json()) as ApiResponse<T>
  return payload.data
}

async function requestWithMeta<T>(
  path: string
): Promise<{ data: T; meta: Record<string, unknown> }> {
  const response = await fetch(`${apiBaseUrl}${path}`)
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`)
  }
  const payload = (await response.json()) as ApiResponse<T>
  return { data: payload.data, meta: payload.meta ?? {} }
}

export function getDashboardMetrics() {
  return request<DashboardMetrics>('/admin/dashboard')
}

export function getAlphabetCounts() {
  return request<Record<string, number>>('/admin/words/alphabet-counts')
}

export function getWordsByLetter(letter: string, page: number) {
  return requestWithMeta<WordSummary[]>(`/admin/words/letter/${letter}?page=${page}&limit=10`).then(
    (result) => ({
      data: result.data,
      meta: result.meta as unknown as WordPage['meta'],
    })
  )
}

export function getWordDetails(id: string) {
  return request<WordDetails>(`/admin/words/${id}`)
}
