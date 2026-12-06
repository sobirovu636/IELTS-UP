import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, Bot, Highlighter, RotateCcw, Type, X, Eraser } from 'lucide-react'
import { useBank } from '../../lib/bank'
import { markActive, today, useStore } from '../../lib/store'
import { isCorrect } from '../../lib/ielts'
import type { ChatMsg, Question } from '../../lib/types'
import { Feedback, QuestionBody } from '../components/Question'
import ChatPanel from '../tutor/ChatPanel'

type Range = [number, number]

function shuffle<T>(a: T[], seed: number) {
  const r = [...a]
  let s = seed
  for (let i = r.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280
    const j = Math.floor((s / 233280) * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

function PassageText({ q, highlights, showEvidence, size, onSelect }: { q: Question; highlights: Range[]; showEvidence: boolean; size: number; onSelect: (r: Range) => void }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const ev = showEvidence ? q.passage.indexOf(q.evidence) : -1
  const marks: { s: number; e: number; cls: string }[] = highlights.map(([s, e]) => ({ s, e, cls: 'hl' }))
  if (ev >= 0) marks.push({ s: ev, e: ev + q.evidence.length, cls: 'evidence' })
  const cuts = [...new Set([0, q.passage.length, ...marks.flatMap((m) => [m.s, m.e])])].sort((a, b) => a - b)
  const segs = cuts.slice(0, -1).map((s, i) => {
    const e = cuts[i + 1]
    const cls = marks.filter((m) => m.s <= s && m.e >= e).map((m) => m.cls)
    const cl = cls.includes('evidence') ? 'evidence' : cls.includes('hl') ? 'hl' : ''
    return { s, e, cl }
  })

  useEffect(() => {
    if (showEvidence) document.getElementById('evidence')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [showEvidence])

  function capture() {
    const sel = window.getSelection()
    if (!sel || sel.isCollapsed || !ref.current || !ref.current.contains(sel.anchorNode)) return
    const range = sel.getRangeAt(0)
    const pre = document.createRange()
    pre.selectNodeContents(ref.current)
    pre.setEnd(range.startContainer, range.startOffset)
    const s = pre.toString().length
    const e = s + range.toString().length
    if (e > s) onSelect([s, e])
    sel.removeAllRanges()
  }

  return (
    <article style={{ fontSize: size }} className="leading-[1.8]">
      <h2 className="display text-xl font-bold mb-3">{q.title}</h2>
      <p ref={ref} onMouseUp={capture} onTouchEnd={() => setTimeout(capture, 10)}>
        {segs.map(({ s, e, cl }) =>
          cl ? (
            <mark key={s} className={cl} id={cl === 'evidence' && s === ev ? 'evidence' : undefined}>
              {q.passage.slice(s, e)}
            </mark>
          ) : (
            <span key={s}>{q.passage.slice(s, e)}</span>
          )
        )}
      </p>
    </article>
  )
}

export default function Runner() {
  const bank = useBank()
  const [sp] = useSearchParams()
  const { progress, update } = useStore()
  const [seed] = useState(() => Math.floor(Math.random() * 100000))
  const [idx, setIdx] = useState(0)
  const [value, setValue] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [tab, setTab] = useState<'passage' | 'questions'>('passage')
  const [size, setSize] = useState(() => Number(localStorage.getItem('ieltsup.textSize')) || 16)
  const [hlMode, setHlMode] = useState(false)
  const [highlights, setHighlights] = useState<Record<string, Range[]>>({})
  const [tutorOpen, setTutorOpen] = useState(false)
  const [chats, setChats] = useState<Record<string, ChatMsg[]>>({})
  const [seconds, setSeconds] = useState(0)
  const shownAt = useRef(Date.now())

  // Freeze the list when the bank loads so answering doesn't reshuffle it.
  const list = useMemo(() => {
    if (!bank) return null
    const filter = sp.get('filter')
    let qs = bank.filter((q) => {
      const a = progress.answers[q.id]
      return (
        (!sp.get('type') || q.type === sp.get('type')) &&
        (!sp.get('difficulty') || String(q.difficulty) === sp.get('difficulty')) &&
        (!filter ||
          (filter === 'new' && !a) ||
          (filter === 'correct' && a?.correct) ||
          (filter === 'incorrect' && a && !a.correct) ||
          (filter === 'saved' && progress.saved.includes(q.id)))
      )
    })
    if (!filter && !sp.get('type') && !sp.get('difficulty')) {
      // "Continue": unanswered first
      qs = [...qs.filter((q) => !progress.answers[q.id]), ...qs.filter((q) => progress.answers[q.id])]
    }
    return sp.get('order') === 'random' ? shuffle(qs, seed) : qs
  }, [bank, sp]) // eslint-disable-line react-hooks/exhaustive-deps

  const q = list?.[idx]
  const retry = sp.get('filter') === 'incorrect'

  useEffect(() => {
    if (!q) return
    const prev = progress.answers[q.id]
    // Retry mode starts with empty boxes.
    setValue(prev && !retry ? prev.answer : '')
    setSubmitted(!!prev && !retry)
    setTab('passage')
    shownAt.current = Date.now()
  }, [q?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => localStorage.setItem('ieltsup.textSize', String(size)), [size])

  if (!list) return <div className="p-8 text-muted">Loading questions…</div>
  if (!list.length || !q)
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <p className="display text-2xl font-bold">Nothing here yet</p>
        <p className="text-muted mt-2">{retry ? 'No mistakes to retry. Nice work!' : 'No questions match this filter.'}</p>
        <Link to="/app/practice" className="btn-primary mt-6">Back to practice</Link>
      </div>
    )

  const saved = progress.saved.includes(q.id)
  const check = () => {
    const correct = isCorrect(q, value)
    const mins = Math.min(5, (Date.now() - shownAt.current) / 60000)
    update((p) =>
      markActive({
        ...p,
        answers: { ...p.answers, [q.id]: { answer: value, correct, at: Date.now(), tries: (p.answers[q.id]?.tries || 0) + 1 } },
        minutes: { ...p.minutes, [today()]: (p.minutes[today()] || 0) + mins },
      })
    )
    setSubmitted(true)
  }
  const go = (d: number) => setIdx((i) => Math.min(list.length - 1, Math.max(0, i + d)))
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0')
  const ss = String(seconds % 60).padStart(2, '0')

  const passagePane = (
    <div className="p-4 sm:p-6 overflow-y-auto min-h-0 h-full">
      <PassageText
        q={q}
        size={size}
        showEvidence={submitted}
        highlights={highlights[q.id] || []}
        onSelect={(r) => hlMode && setHighlights((h) => ({ ...h, [q.id]: [...(h[q.id] || []), r] }))}
      />
      {hlMode && <p className="text-xs text-muted mt-4">Highlighter on: select text in the passage to mark it.</p>}
    </div>
  )

  const questionPane = (
    <div className="p-4 sm:p-6 overflow-y-auto min-h-0 h-full grid content-start gap-4">
      <div className="text-sm text-muted num">Question {idx + 1} of {list.length}</div>
      <QuestionBody q={q} value={value} onChange={setValue} submitted={submitted} size={size} />
      {!submitted ? (
        <button className="btn-primary" disabled={!value.trim()} onClick={check}>Check answer</button>
      ) : (
        <>
          <Feedback q={q} value={value} />
          <div className="flex flex-wrap gap-2">
            <button className="btn-line" onClick={() => { setValue(''); setSubmitted(false) }}>
              <RotateCcw className="size-4" /> Try again
            </button>
            <button className="btn-ghost" onClick={() => setTutorOpen(true)}>
              <Bot className="size-4" /> Ask IELTS Up
            </button>
            {idx < list.length - 1 && (
              <button className="btn-primary ml-auto" onClick={() => go(1)}>
                Next <ArrowRight className="size-4" />
              </button>
            )}
          </div>
        </>
      )}
      {!submitted && (
        <button className="text-sm text-brand font-semibold justify-self-start" onClick={() => setTutorOpen(true)}>
          Need a hint? Ask IELTS Up
        </button>
      )}
    </div>
  )

  return (
    <div className="h-dvh flex flex-col">
      {/* Top bar */}
      <header className="flex items-center gap-1 sm:gap-2 px-2 sm:px-4 h-14 border-b border-line bg-surface shrink-0">
        <Link to="/app/practice" className="btn-ghost min-h-10 px-2.5" aria-label="Exit practice">
          <X className="size-5" />
        </Link>
        <span className="num font-bold text-sm sm:text-base px-2" aria-label="Time on this set">{mm}:{ss}</span>
        <div className="ml-auto flex items-center gap-1">
          <button className="btn-ghost min-h-10 px-2.5" onClick={() => setSize((s) => (s >= 20 ? 14 : s + 2))} aria-label={`Text size ${size}px`}>
            <Type className="size-5" />
          </button>
          <button className={`btn-ghost min-h-10 px-2.5 ${hlMode ? 'bg-zest text-plum' : ''}`} onClick={() => setHlMode(!hlMode)} aria-pressed={hlMode} aria-label="Highlighter">
            <Highlighter className="size-5" />
          </button>
          {!!highlights[q.id]?.length && (
            <button className="btn-ghost min-h-10 px-2.5" onClick={() => setHighlights((h) => ({ ...h, [q.id]: [] }))} aria-label="Clear highlights">
              <Eraser className="size-5" />
            </button>
          )}
          <button
            className="btn-ghost min-h-10 px-2.5"
            onClick={() => update((p) => ({ ...p, saved: saved ? p.saved.filter((x) => x !== q.id) : [...p.saved, q.id] }))}
            aria-pressed={saved}
            aria-label={saved ? 'Remove from saved' : 'Save question'}
          >
            {saved ? <BookmarkCheck className="size-5 text-brand" /> : <Bookmark className="size-5" />}
          </button>
          <button className={`btn-ghost min-h-10 px-2.5 ${tutorOpen ? 'bg-brand-soft text-brand' : ''}`} onClick={() => setTutorOpen(!tutorOpen)} aria-label="Tutor">
            <Bot className="size-5" />
          </button>
        </div>
      </header>

      {/* Phone tabs */}
      <div className="md:hidden grid grid-cols-2 border-b border-line bg-surface shrink-0" role="tablist">
        {(['passage', 'questions'] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`py-3 font-semibold capitalize border-b-2 ${tab === t ? 'border-ultraviolet text-brand' : 'border-transparent text-muted'}`}>
            {t === 'passage' ? 'Passage' : 'Question'}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 flex">
        <div className={`flex-1 min-w-0 min-h-0 md:grid md:grid-cols-2 md:divide-x divide-line`}>
          <div className={`${tab === 'passage' ? 'block' : 'hidden'} md:block h-full min-h-0`}>{passagePane}</div>
          <div className={`${tab === 'questions' ? 'block' : 'hidden'} md:block h-full min-h-0 bg-surface`}>{questionPane}</div>
        </div>
        <AnimatePresence>
          {tutorOpen && (
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed inset-0 z-40 lg:static lg:w-[380px] lg:shrink-0 bg-surface lg:border-l border-line flex flex-col"
            >
              <div className="flex items-center justify-between px-4 h-14 border-b border-line shrink-0">
                <span className="display font-bold">IELTS Up tutor</span>
                <button className="btn-ghost min-h-10 px-2.5" onClick={() => setTutorOpen(false)} aria-label="Close tutor">
                  <X className="size-5" />
                </button>
              </div>
              <div className="flex-1 min-h-0">
                <ChatPanel
                  compact
                  messages={chats[q.id] || []}
                  setMessages={(m) => setChats((c) => ({ ...c, [q.id]: m }))}
                  context={{ q, studentAnswer: value, submitted }}
                  suggestions={submitted ? ['Why is this the answer?', 'Explain the trap', 'Give me a similar question'] : ['Give me a hint', 'What should I look for?', 'Explain this question type']}
                />
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* Navigator */}
      <footer className="shrink-0 border-t border-line bg-surface pb-safe">
        <div className="flex items-center gap-2 px-2 sm:px-4 h-14">
          <button className="btn-ghost min-h-10 px-2.5" onClick={() => go(-1)} disabled={idx === 0} aria-label="Previous question">
            <ArrowLeft className="size-5" />
          </button>
          <div className="flex-1 overflow-x-auto flex gap-1.5 py-1 no-scrollbar" aria-label="Question navigator">
            {list.map((x, i) => {
              const a = progress.answers[x.id]
              return (
                <button
                  key={x.id}
                  onClick={() => setIdx(i)}
                  aria-current={i === idx}
                  aria-label={`Question ${i + 1}${a ? (a.correct ? ', correct' : ', wrong') : ''}`}
                  className={`num shrink-0 size-9 rounded-lg text-sm font-bold border transition ${
                    i === idx ? 'border-ultraviolet bg-ultraviolet text-white' : a ? (a.correct ? 'border-good/40 bg-good-soft text-good' : 'border-bad/40 bg-bad-soft text-bad') : 'border-line text-muted'
                  }`}
                >
                  {i + 1}
                </button>
              )
            })}
          </div>
          <button className="btn-ghost min-h-10 px-2.5" onClick={() => go(1)} disabled={idx === list.length - 1} aria-label="Next question">
            <ArrowRight className="size-5" />
          </button>
        </div>
      </footer>
    </div>
  )
}
