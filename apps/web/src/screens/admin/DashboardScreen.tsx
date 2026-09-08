import { useEffect, useState } from 'react'
import {
  getAlphabetCounts,
  getDashboardMetrics,
  getWordDetails,
  getWordsByLetter,
  type DashboardMetrics,
  type WordDetails,
  type WordPage,
} from '../../services/adminApi'

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

export function DashboardScreen() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null)
  const [alphabetCounts, setAlphabetCounts] = useState<Record<string, number>>({})
  const [selectedLetter, setSelectedLetter] = useState('A')
  const [wordPage, setWordPage] = useState<WordPage | null>(null)
  const [selectedWord, setSelectedWord] = useState<WordDetails | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    Promise.all([getDashboardMetrics(), getAlphabetCounts()])
      .then(([dashboardMetrics, counts]) => {
        setMetrics(dashboardMetrics)
        setAlphabetCounts(counts)
      })
      .catch(() => setError('Unable to load dashboard data. Check that the API is running.'))
      .finally(() => setIsLoading(false))
  }, [])

  useEffect(() => {
    setSelectedWord(null)
    getWordsByLetter(selectedLetter, 1)
      .then(setWordPage)
      .catch(() => setError('Unable to load words for this letter.'))
  }, [selectedLetter])

  const selectPage = (page: number) => {
    getWordsByLetter(selectedLetter, page)
      .then(setWordPage)
      .catch(() => setError('Unable to load this page of words.'))
  }

  const selectWord = (id: string) => {
    getWordDetails(id)
      .then(setSelectedWord)
      .catch(() => setError('Unable to load grammar details for this word.'))
  }

  if (isLoading) {
    return (
      <div className="rounded-xl bg-white p-8 text-sm text-slate-500">Loading dashboard...</div>
    )
  }

  if (error && !metrics) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-sm text-red-700">
        {error}
      </div>
    )
  }

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-sm font-medium text-blue-600">Admin Portal</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">Dashboard</h2>
        <p className="mt-2 text-sm text-slate-600">
          Monitor vocabulary activity and review progress.
        </p>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Total Words" value={metrics?.words ?? 0} />
        <MetricCard label="Total Users" value={metrics?.users ?? 0} />
        <MetricCard label="Review Queue" value={metrics?.reviewQueue ?? 0} />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-semibold text-slate-900">Vocabulary</h3>
            <p className="mt-1 text-sm text-slate-500">
              Select a letter to browse ten words per page.
            </p>
          </div>
          <span className="text-sm font-medium text-slate-500">
            {selectedLetter}: {alphabetCounts[selectedLetter] ?? 0}
          </span>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-2 sm:grid-cols-13">
          {alphabet.map((letter) => (
            <button
              key={letter}
              type="button"
              onClick={() => setSelectedLetter(letter)}
              className={`rounded-lg px-2 py-2 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                selectedLetter === letter
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              title={`${alphabetCounts[letter] ?? 0} words beginning with ${letter}`}
            >
              {letter}
            </button>
          ))}
        </div>

        <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {wordPage?.data.map((word) => (
            <button
              key={word.id}
              type="button"
              onClick={() => selectWord(word.id)}
              className="rounded-lg border border-slate-200 px-4 py-3 text-left text-sm font-medium text-slate-800 transition hover:border-blue-300 hover:bg-blue-50"
            >
              {word.word}
            </button>
          ))}
        </div>

        {wordPage && wordPage.meta.totalPages > 1 && (
          <div className="mt-5 flex flex-wrap gap-2" aria-label="Word pagination">
            {Array.from({ length: wordPage.meta.totalPages }, (_, index) => index + 1).map(
              (page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => selectPage(page)}
                  className={`size-9 rounded-lg text-sm font-medium ${
                    wordPage.meta.page === page
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {page}
                </button>
              )
            )}
          </div>
        )}
      </div>

      {selectedWord && <WordGrammarPanel word={selectedWord} />}
    </section>
  )
}

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
        {value.toLocaleString()}
      </p>
    </div>
  )
}

function WordGrammarPanel({ word }: { word: WordDetails }) {
  return (
    <div className="rounded-xl border border-blue-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-blue-600">Grammar details</p>
      <h3 className="mt-1 text-xl font-semibold text-slate-900">{word.word}</h3>
      <div className="mt-4 space-y-5">
        {word.meanings.map((meaning, index) => (
          <div
            key={meaning.id}
            className="border-t border-slate-100 pt-4 first:border-0 first:pt-0"
          >
            <p className="text-sm text-slate-600">
              Meaning {index + 1}: {meaning.definition}
            </p>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <GrammarItem label="Part of speech" value={meaning.grammar.partOfSpeech} />
              <GrammarItem label="Countability" value={meaning.grammar.countability} />
              <GrammarItem label="Usage" value={meaning.grammar.usage} />
              <GrammarItem label="Transitivity" value={meaning.grammar.transitivity} />
            </dl>
          </div>
        ))}
      </div>
    </div>
  )
}

function GrammarItem({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 text-slate-800">{value || 'Not provided'}</dd>
    </div>
  )
}
