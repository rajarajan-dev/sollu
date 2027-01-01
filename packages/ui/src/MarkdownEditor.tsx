import { useState, useRef, useDeferredValue, useMemo, useEffect, type ReactNode } from 'react'
import {
  blocks,
  safeUrl,
  tools,
  format,
  type Tool,
  type Token,
  type MarkedToken,
  type EditorProps,
} from '@repo/shared/editor'
import '@fontsource/jetbrains-mono/400.css'

function render(tokens: Token[]): ReactNode {
  return tokens.map((token, i) => {
    const t = token as MarkedToken
    switch (t.type) {
      case 'heading': {
        const H = t.depth === 1 ? 'h1' : t.depth === 2 ? 'h2' : 'h3'
        return (
          <H
            key={i}
            className={
              t.depth === 1 ? 'font-action text-[36px]/[44px]' : 'font-action text-[22px]/[30px]'
            }
          >
            {render(t.tokens)}
          </H>
        )
      }
      case 'paragraph':
        return <p key={i}>{render(t.tokens)}</p>
      case 'strong':
        return (
          <strong className="font-action" key={i}>
            {render(t.tokens)}
          </strong>
        )
      case 'em':
        return <em key={i}>{render(t.tokens)}</em>
      case 'del':
        return <del key={i}>{render(t.tokens)}</del>
      case 'blockquote':
        return (
          <blockquote key={i} className="border-l-4 border-primary py-2 pl-5 text-muted">
            {render(t.tokens)}
          </blockquote>
        )
      case 'list': {
        const List = t.ordered ? 'ol' : 'ul'
        return (
          <List
            key={i}
            start={t.ordered ? Number(t.start) : undefined}
            className={t.ordered ? 'list-decimal pl-6' : 'list-disc pl-6'}
          >
            {t.items.map((el, j) => (
              <li key={j}>{render(el.tokens)}</li>
            ))}
          </List>
        )
      }
      case 'table':
        return (
          <div className="overflow-auto" key={i}>
            <table className="w-full text-left text-base">
              <thead className="bg-background">
                <tr>
                  {t.header.map((h, j) => (
                    <th key={j} className="px-4 py-3 font-action">
                      {render(h.tokens)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {t.rows.map((r, j) => (
                  <tr key={j}>
                    {r.map((cell, k) => (
                      <td key={k} className="p-4">
                        {render(cell.tokens)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      case 'link':
        return (
          <a
            key={i}
            href={safeUrl(t.href)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline"
          >
            {render(t.tokens)}
          </a>
        )
      case 'image':
        return safeUrl(t.href) ? (
          <img key={i} src={t.href} referrerPolicy="no-referrer" alt={t.text} />
        ) : (
          t.text
        )
      case 'code':
        return (
          <pre key={i} className="overflow-auto rounded-control bg-background p-4 text-base">
            {t.text}
          </pre>
        )
      case 'codespan':
        return (
          <code key={i} className="bg-background">
            {t.text}
          </code>
        )
      case 'br':
        return <br key={i} />
      case 'hr':
        return <hr key={i} />
      case 'text':
        return t.tokens ? render(t.tokens) : t.text
      case 'html':
      case 'escape':
        return t.text
      default:
        return null
    }
  })
}
export function MarkdownPreview({ value }: { value: string }) {
  const deferred = useDeferredValue(value)
  const body = useMemo(() => render(blocks(deferred)), [deferred])
  return (
    <article className="space-y-6 break-words p-5 font-field text-lg leading-[26px] text-ink lg:p-8">
      {deferred.trim() ? (
        body
      ) : (
        <p className="text-base text-muted">Your preview will appear here.</p>
      )}
    </article>
  )
}
export function MarkdownToolbar({
  apply,
  full,
  toggle,
}: {
  apply: (tool: Tool) => void
  full: boolean
  toggle: () => void
}) {
  return (
    <div
      role="group"
      aria-label="Formatting"
      className="flex shrink-0 items-center justify-between gap-2 px-3 py-3 lg:px-5"
    >
      <div className="flex min-w-0 items-center overflow-x-auto">
        {tools.map((t) => (
          <button
            key={t[0]}
            type="button"
            title={t[1]}
            aria-label={t[1]}
            className={
              'h-11 shrink-0 rounded-control px-2 font-button font-action text-muted hover:bg-selected hover:text-primary focus-visible:outline-inset ' +
              (['List', 'H1'].includes(t[0]) ? 'ml-2 border-l border-border pl-4 ' : '') +
              (t[0] === 'S' ? 'line-through' : t[0] === 'I' ? 'italic' : '')
            }
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => apply(t)}
          >
            {t[0]}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={toggle}
        aria-pressed={full}
        className="shrink-0 rounded-control px-2 py-2 font-button font-action text-primary hover:bg-selected"
      >
        {full ? 'Exit full screen' : 'Full screen'}
      </button>
    </div>
  )
}
export function MarkdownEditor({ value, onChange, readOnly }: EditorProps) {
  const input = useRef<HTMLTextAreaElement>(null)
  const overlay = useRef<HTMLPreElement>(null)
  const [full, setFull] = useState(false)
  const [preview, setPreview] = useState(false)
  useEffect(() => {
    if (!full) return
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') setFull(false)
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [full])
  function apply(tool: Tool) {
    const el = input.current!
    const result = format(value, { start: el.selectionStart, end: el.selectionEnd }, tool)
    setPreview(false)
    onChange(result.text)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(result.start, result.end)
    })
  }
  const code =
    "absolute inset-0 m-0 h-full w-full overflow-auto whitespace-pre-wrap break-words p-5 lg:p-8 font-['JetBrains_Mono',monospace] text-[16px] leading-8"
  return (
    <section
      aria-label="Markdown editor"
      className={
        'flex flex-col overflow-hidden border border-border bg-surface ' +
        (full ? 'fixed inset-0 z-50' : 'h-[calc(100dvh-264px)] min-h-[420px] rounded-control')
      }
    >
      <MarkdownToolbar apply={apply} full={full} toggle={() => setFull(!full)} />
      <div className="flex bg-background md:hidden">
        {['Markdown', 'Live preview'].map((label, i) => (
          <button
            type="button"
            key={label}
            aria-pressed={preview === !!i}
            onClick={() => setPreview(!!i)}
            className="h-12 flex-1 text-sm font-action uppercase text-muted aria-pressed:border-b-2 aria-pressed:border-primary aria-pressed:text-primary"
          >
            {label}
          </button>
        ))}
      </div>
      <div className="grid min-h-0 flex-1 grid-rows-1 md:grid-cols-2">
        <div
          className={
            'min-w-0 flex-col md:flex md:border-r md:border-border ' + (preview ? 'hidden' : 'flex')
          }
        >
          <div className="hidden bg-background px-8 py-3 text-sm font-action uppercase text-muted md:block">
            Markdown
          </div>
          <div className="relative flex-1 focus-within:ring-2 focus-within:ring-inset focus-within:ring-focus">
            <pre
              ref={overlay}
              aria-hidden="true"
              className={code + ' pointer-events-none text-ink'}
            >
              {value.split('\n').map((line, i) => (
                <span key={i} className={/^#{1,6} /.test(line) ? 'text-primary' : ''}>
                  {i > 0 ? '\n' : ''}
                  {line}
                </span>
              ))}
              {'\n'}
            </pre>
            <textarea
              readOnly={readOnly}
              ref={input}
              spellCheck={false}
              aria-label="Markdown source"
              placeholder="Write Markdown in any structure..."
              value={value}
              onScroll={(e) => {
                if (overlay.current) overlay.current.scrollTop = e.currentTarget.scrollTop
              }}
              onChange={(e) => onChange(e.target.value)}
              className={
                code +
                ' resize-none bg-transparent text-transparent caret-ink outline-none placeholder:font-field placeholder:text-muted selection:bg-primary/20'
              }
            />
          </div>
        </div>
        <div className={'min-w-0 flex-col md:flex ' + (preview ? 'flex' : 'hidden')}>
          <div className="hidden bg-background px-8 py-3 text-sm font-action uppercase text-muted md:block">
            Live preview
          </div>
          <div className="flex-1 overflow-auto">
            <MarkdownPreview value={value} />
          </div>
        </div>
      </div>
    </section>
  )
}
