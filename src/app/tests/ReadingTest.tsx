import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ArrowRight, Check, ChevronLeft, ChevronRight, Flag, X, Clock, RotateCcw } from 'lucide-react'
import { useAuth } from '../../lib/auth'
import { markActive, today, useStore } from '../../lib/store'
import { fmtBand, isCorrect, rawToBand, wordCount } from '../../lib/ielts'
import { setFullBand } from '../../lib/fulltest'
import type { Question } from '../../lib/types'
import { choicesFor } from '../components/Question'

interface Para { label: string; text: string }
interface Passage { id: string; title: string; paragraphs: Para[] }
interface MockQ extends Omit<Question, 'title' | 'passage'> { passage: string; group: string }
interface Mock { id: string; title: string; minutes: number; passages: Passage[]; questions: MockQ[] }
interface Saved { answers: Record<string, string>; flags: string[]; endsAt: number; mode: string; checked: string[] }

const asQuestion = (q: MockQ, p?: Passage): Question => ({ ...q, title: p?.title || '', passage: p ? p.paragraphs.map((x) => x.text).join('\n') : '' })

function PassageView({ p, evidence, size }: { p: Passage; evidence: string | null; size: number }) {
  useEffect(() => {
    if (evidence) document.getElementById('mock-evidence')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [evidence])
  return (
    <article style={{ fontSize: size }} className="leading-[1.8]">
      <h2 className="display text-xl font-bold mb-4">{p.title}</h2>
      {p.paragraphs.map((para) => {
        const i = evidence ? para.text.indexOf(evidence) : -1
        return (
          <p key={para.label} className="mb-4 flex gap-3">
            <span className="num font-bold text-brand shrink-0 w-4">{para.label}</span>
            <span>
              {i < 0 ? (
                para.text
              ) : (
                <>
                  {para.text.slice(0, i)}
                  <mark className="evidence" id="mock-evidence">{evidence}</mark>
                  {para.text.slice(i + evidence!.length)}
                </>
              )}
            </span>
          </p>
        )
      })}
    </article>
  )
}

export default function ReadingTest() {
  const [sp] = useSearchParams()
  const id = sp.get('id') || ''
  const mode = sp.get('mode') === 'practice' ? 'practice' : 'exam'
  const full = sp.get('full') === '1'
  const nav = useNavigate()
  const { user } = useAuth()
  const { update } = useStore()
  const [mock, setMock] = useState<Mock | null>(null)
  const [error, setError] = useState('')
  const key = `ieltsup.mock.${id}`

  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [flags, setFlags] = useState<string[]>([])
  const [checked, setChecked] = useState<string[]>([])
  const [endsAt, setEndsAt] = useState(0)
  const [now, setNow] = useState(Date.now())
  const [current, setCurrent] = useState(0)
  const [tab, setTab] = useState<'passage' | 'questions'>('passage')
  const [split, setSplit] = useState(50)
  const [size] = useState(() => Number(localStorage.getItem('ieltsup.textSize')) || 16)
  const [confirm, setConfirm] = useState(false)
  const [result, setResult] = useState<null | { raw: number; band: number }>(null)
  const [reviewQ, setReviewQ] = useState<string | null>(null)
  const dragging = useRef(false)
  const splitRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}mocks/${id}.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((m: Mock) => {
        setMock(m)
        let saved: Saved | null = null
        try {
          saved = JSON.parse(localStorage.getItem(key) || 'null')
        } catch {
          /* ignore */
        }
        if (saved && saved.mode === mode) {
          setAnswers(saved.answers)
          setFlags(saved.flags)
          setChecked(saved.checked || [])
          setEndsAt(saved.endsAt)
        } else setEndsAt(Date.now() + m.minutes * 60_000)
      })
      .catch(() => setError('This test could not be loaded.'))
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!mock || result || !endsAt) return
    try {
      localStorage.setItem(key, JSON.stringify({ answers, flags, endsAt, mode, checked } satisfies Saved))
    } catch {
      /* ignore */
    }
  }, [answers, flags, checked, endsAt, mock, result]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  const qs = mock?.questions || []
  const q = qs[current]
  const passage = mock?.passages.find((p) => p.id === q?.passage)
  const remaining = Math.max(0, endsAt - now)

  const submit = useCallback(() => {
    if (!mock) return
    const raw = mock.questions.filter((x) => isCorrect(asQuestion(x), answers[x.id] || '')).length
    const band = rawToBand(raw, user?.profile?.module === 'general' ? 'general' : 'academic')
    setResult({ raw, band })
    if (full) setFullBand('reading', band)
    setConfirm(false)
    localStorage.removeItem(key)
    const minutes = Math.min(mock.minutes, (mock.minutes * 60_000 - Math.max(0, endsAt - Date.now())) / 60_000)
    update((p) =>
      markActive({
        ...p,
        attempts: [...p.attempts, { skill: 'reading' as const, band, at: Date.now(), label: mock.id }].slice(-100),
        minutes: { ...p.minutes, [today()]: (p.minutes[today()] || 0) + minutes },
      })
    )
    window.scrollTo(0, 0)
  }, [mock, answers, endsAt, user]) // eslint-disable-line react-hooks/exhaustive-deps

  // Exam mode: auto-submit at 0
  useEffect(() => {
    if (mode === 'exam' && mock && endsAt && remaining === 0 && !result) submit()
  }, [remaining]) // eslint-disable-line react-hooks/exhaustive-deps

  // Draggable divider
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (!dragging.current || !splitRef.current) return
      const r = splitRef.current.getBoundingClientRect()
      setSplit(Math.min(75, Math.max(25, ((e.clientX - r.left) / r.width) * 100)))
    }
    const up = () => (dragging.current = false)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
  }, [])

  const groupQs = useMemo(() => (q ? qs.filter((x) => x.group === q.group) : []), [q, qs])

  if (error) return <div className="p-8 text-center"><p>{error}</p><Link to="/app/tests" className="btn-primary mt-4">Back to tests</Link></div>
  if (!mock || !q || !passage) return <div className="p-8 text-muted">Loading test…</div>

  // ---------- Results ----------
  if (result) {
    const byPassage = mock.passages.map((p) => ({ p, items: mock.questions.filter((x) => x.passage === p.id) }))
    const rq = reviewQ ? mock.questions.find((x) => x.id === reviewQ) : null
    const rp = rq ? mock.passages.find((p) => p.id === rq.passage) : null
    return (
      <div className="min-h-dvh bg-bg">
        <div className="scope-dark bg-plum">
          <div className="mx-auto max-w-4xl px-5 py-8 sm:py-12">
            <Link to="/app/tests" className="text-white/75 text-sm hover:text-white">← Back to tests</Link>
            <h1 className="display text-white text-3xl sm:text-4xl font-extrabold mt-3">{mock.title} results</h1>
            <div className="grid grid-cols-2 gap-3 mt-6 max-w-md">
              <div className="rounded-2xl bg-white/10 p-4">
                <div className="text-white/70 text-sm">Raw score</div>
                <div className="num text-white text-4xl font-bold">{result.raw}<span className="text-xl text-white/60">/40</span></div>
              </div>
              <div className="rounded-2xl bg-zest p-4">
                <div className="text-plum/80 text-sm font-semibold">Band estimate</div>
                <div className="num text-plum text-4xl font-bold">{fmtBand(result.band)}</div>
              </div>
            </div>
            <p className="text-white/70 text-sm mt-4">Estimated from the {user?.profile?.module === 'general' ? 'General Training' : 'Academic'} band table. Official scores may differ.</p>
          </div>
        </div>
        <div className="mx-auto max-w-4xl px-4 sm:px-5 py-6 grid gap-6">
          {byPassage.map(({ p, items }) => (
            <section key={p.id}>
              <h2 className="display font-bold text-lg mb-2">{p.title}</h2>
              <div className="grid gap-2">
                {items.map((x) => {
                  const n = mock.questions.indexOf(x) + 1
                  const ok = isCorrect(asQuestion(x, p), answers[x.id] || '')
                  const open = reviewQ === x.id
                  return (
                    <div key={x.id} className={`panel overflow-hidden ${ok ? '' : 'border-bad/40'}`}>
                      <button className="w-full text-left p-3.5 flex items-start gap-3" onClick={() => setReviewQ(open ? null : x.id)} aria-expanded={open}>
                        <span className={`num shrink-0 size-7 rounded-lg grid place-items-center text-sm font-bold ${ok ? 'bg-good-soft text-good' : 'bg-bad-soft text-bad'}`}>{n}</span>
                        <span className="flex-1 min-w-0">
                          <span className="block font-semibold">{x.prompt}</span>
                          <span className="text-sm">
                            <span className={ok ? 'text-good' : 'text-bad'}>You: {answers[x.id] || '(blank)'}</span>
                            {!ok && <span className="text-muted"> · Answer: <span className="text-good">{x.answer[0]}</span></span>}
                          </span>
                        </span>
                        {ok ? <Check className="size-5 text-good shrink-0" /> : <X className="size-5 text-bad shrink-0" />}
                      </button>
                      {open && (
                        <div className="px-4 pb-4 text-sm">
                          <p className="leading-relaxed">{x.explanation}</p>
                          <p className="mt-2 text-muted">Evidence: <mark className="evidence">“{x.evidence}”</mark></p>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          ))}
          {rq && rp && <div className="sr-only" aria-live="polite">Reviewing question {mock.questions.indexOf(rq) + 1}</div>}
          <div className="flex flex-wrap gap-2">
            {full && <Link to="/app/tests/full" className="btn-zest">Continue the full test <ArrowRight className="size-4" /></Link>}
            <button className={full ? 'btn-line' : 'btn-primary'} onClick={() => nav('/app/practice/run?filter=incorrect')}><RotateCcw className="size-4" /> Practise similar questions</button>
            <Link to="/app" className="btn-line">Back to dashboard</Link>
          </div>
        </div>
      </div>
    )
  }

  // ---------- Test ----------
  const mm = String(Math.floor(remaining / 60000)).padStart(2, '0')
  const ss = String(Math.floor((remaining % 60000) / 1000)).padStart(2, '0')
  const low = remaining < 5 * 60_000
  const answered = qs.filter((x) => (answers[x.id] || '').trim()).length
  const set = (qid: string, v: string) => setAnswers((a) => ({ ...a, [qid]: v }))
  const showEvidence = mode === 'practice' && checked.includes(q.id) ? q.evidence : null
  const firstOfGroup = qs.indexOf(groupQs[0])

  const questionsPane = (
    <div className="p-4 sm:p-6 grid gap-5 content-start" style={{ fontSize: size }}>
      <div>
        <div className="text-sm text-muted num">Questions {firstOfGroup + 1}–{firstOfGroup + groupQs.length}</div>
        <p className="italic text-muted text-[0.92em] mt-1">{q.instructions}</p>
        {q.type === 'headings' && q.options && (
          <div className="panel p-3 mt-3 text-[0.92em] grid gap-1">
            <div className="font-bold text-sm mb-1">List of headings</div>
            {q.options.map((o) => <div key={o}>{o}</div>)}
          </div>
        )}
      </div>
      {groupQs.map((x) => {
        const n = qs.indexOf(x) + 1
        const choices = choicesFor(asQuestion(x))
        const isCurrent = x.id === q.id
        const isChecked = mode === 'practice' && checked.includes(x.id)
        const ok = isChecked && isCorrect(asQuestion(x), answers[x.id] || '')
        return (
          <div key={x.id} id={`mq-${x.id}`} className={`rounded-2xl p-3 -mx-3 transition ${isCurrent ? 'bg-brand-soft/60' : ''}`} onClick={() => setCurrent(qs.indexOf(x))}>
            <div className="flex items-start gap-2">
              <span className="num font-bold text-brand w-6 shrink-0">{n}</span>
              <p className="font-semibold leading-relaxed flex-1">{x.prompt}</p>
              <button
                className={`shrink-0 p-1.5 rounded-lg ${flags.includes(x.id) ? 'text-[#E8590C]' : 'text-muted hover:text-ink'}`}
                onClick={(e) => { e.stopPropagation(); setFlags((f) => (f.includes(x.id) ? f.filter((y) => y !== x.id) : [...f, x.id])) }}
                aria-pressed={flags.includes(x.id)}
                aria-label={`Flag question ${n} for review`}
              >
                <Flag className={`size-4 ${flags.includes(x.id) ? 'fill-current' : ''}`} />
              </button>
            </div>
            <div className="mt-2 pl-8">
              {choices ? (
                <div className={`grid gap-1.5 ${x.type === 'mcq' && x.options && x.options[0].length < 18 ? 'grid-cols-4 sm:grid-cols-7' : ''} ${x.type === 'headings' ? 'grid-cols-4 sm:grid-cols-8' : ''} ${x.type === 'tfng' || x.type === 'ynng' ? 'grid-cols-3' : ''}`}>
                  {choices.map((c) => {
                    const picked = answers[x.id] === c.value
                    const compact = x.type === 'headings' || (x.type === 'mcq' && x.options && x.options[0].length < 18)
                    const key = isChecked && x.answer.includes(c.value)
                    const wrong = isChecked && picked && !key
                    return (
                      <button
                        key={c.value}
                        disabled={isChecked}
                        onClick={(e) => { e.stopPropagation(); set(x.id, picked ? '' : c.value); setCurrent(qs.indexOf(x)) }}
                        aria-pressed={picked}
                        className={`rounded-xl border px-3 py-2 min-h-11 text-left text-[0.92em] transition ${compact ? 'text-center font-bold num' : ''} ${
                          key ? 'border-good bg-good-soft' : wrong ? 'border-bad bg-bad-soft' : picked ? 'border-ultraviolet bg-ultraviolet text-white' : 'border-line bg-surface hover:border-ultraviolet/60'
                        }`}
                      >
                        {compact ? c.value : c.label}
                      </button>
                    )
                  })}
                </div>
              ) : (
                <div>
                  <input
                    className={`input max-w-sm ${isChecked ? (ok ? 'border-good bg-good-soft' : 'border-bad bg-bad-soft') : ''}`}
                    value={answers[x.id] || ''}
                    disabled={isChecked}
                    onFocus={() => setCurrent(qs.indexOf(x))}
                    onChange={(e) => set(x.id, e.target.value)}
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    aria-label={`Answer to question ${n}`}
                  />
                  {x.wordLimit && wordCount(answers[x.id] || '') > x.wordLimit && <p className="text-xs text-bad font-semibold mt-1">Over the word limit ({x.wordLimit} max)</p>}
                </div>
              )}
              {mode === 'practice' && !isChecked && (answers[x.id] || '').trim() && (
                <button className="text-sm text-brand font-semibold mt-2" onClick={(e) => { e.stopPropagation(); setChecked((c) => [...c, x.id]); setCurrent(qs.indexOf(x)) }}>Check</button>
              )}
              {isChecked && (
                <div className={`mt-2 text-sm rounded-xl p-3 ${ok ? 'bg-good-soft' : 'bg-bad-soft'}`}>
                  <span className={`font-bold ${ok ? 'text-good' : 'text-bad'}`}>{ok ? 'Correct' : `Answer: ${x.answer[0]}`}</span> · {x.explanation}
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )

  return (
    <div className="h-dvh flex flex-col bg-bg">
      <header className="flex items-center gap-2 px-3 sm:px-4 h-14 border-b border-line bg-surface shrink-0">
        <button className="btn-ghost min-h-10 px-2.5" onClick={() => nav(full ? '/app/tests/full' : '/app/tests')} aria-label="Leave test (progress is saved)"><X className="size-5" /></button>
        <div className="min-w-0">
          <div className="font-bold text-sm truncate">{mock.title}</div>
          <div className="text-xs text-muted">{mode === 'exam' ? 'Exam mode' : 'Practice mode'} · {answered}/40 answered</div>
        </div>
        <div className={`ml-auto num font-bold flex items-center gap-1.5 px-3 py-1.5 rounded-xl ${low ? 'bg-bad-soft text-bad' : 'bg-surface-2'}`} aria-label="Time remaining" role="timer">
          <Clock className="size-4" /> {mm}:{ss}
        </div>
        <button className="btn-primary min-h-10" onClick={() => setConfirm(true)}>Submit</button>
      </header>

      <div className="md:hidden grid grid-cols-2 border-b border-line bg-surface shrink-0" role="tablist">
        {(['passage', 'questions'] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`py-3 font-semibold border-b-2 ${tab === t ? 'border-ultraviolet text-brand' : 'border-transparent text-muted'}`}>
            {t === 'passage' ? `Passage ${mock.passages.indexOf(passage) + 1}` : 'Questions'}
          </button>
        ))}
      </div>

      <div ref={splitRef} className="flex-1 min-h-0 flex">
        <div className={`${tab === 'passage' ? 'block' : 'hidden'} md:block min-w-0 overflow-y-auto p-4 sm:p-6 basis-full md:basis-(--b)`} style={{ '--b': `${split}%` } as React.CSSProperties}>
          <PassageView p={passage} evidence={showEvidence} size={size} />
        </div>
        <div
          className="hidden md:flex w-3 shrink-0 cursor-col-resize items-center justify-center bg-line/60 hover:bg-ultraviolet/30 select-none touch-none"
          onPointerDown={() => (dragging.current = true)}
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize panels"
        >
          <span className="h-10 w-1 rounded-full bg-muted/50" />
        </div>
        <div className={`${tab === 'questions' ? 'block' : 'hidden'} md:block min-w-0 overflow-y-auto bg-surface basis-full md:basis-(--b)`} style={{ '--b': `${100 - split}%` } as React.CSSProperties}>
          {questionsPane}
        </div>
      </div>

      <footer className="shrink-0 border-t border-line bg-surface pb-safe">
        <div className="flex items-center gap-2 px-2 sm:px-4 h-14">
          <button className="btn-ghost min-h-10 px-2.5" disabled={current === 0} onClick={() => setCurrent(current - 1)} aria-label="Previous question"><ChevronLeft className="size-5" /></button>
          <div className="flex-1 overflow-x-auto no-scrollbar flex gap-1 py-1" aria-label="Question navigator">
            {qs.map((x, i) => {
              const done = (answers[x.id] || '').trim()
              const flagged = flags.includes(x.id)
              const newPassage = i > 0 && x.passage !== qs[i - 1].passage
              return (
                <span key={x.id} className="flex items-center gap-1 shrink-0">
                  {newPassage && <span className="w-px h-6 bg-line mx-1" aria-hidden />}
                  <button
                    onClick={() => { setCurrent(i); setTab('questions'); setTimeout(() => document.getElementById(`mq-${x.id}`)?.scrollIntoView({ block: 'center' }), 50) }}
                    aria-current={i === current}
                    aria-label={`Question ${i + 1}${done ? ', answered' : ''}${flagged ? ', flagged' : ''}`}
                    className={`relative num size-9 rounded-lg text-sm font-bold border ${i === current ? 'border-ultraviolet ring-2 ring-ultraviolet/30' : 'border-line'} ${done ? 'bg-plum text-white dark:bg-glow dark:text-plum' : 'bg-surface text-muted'}`}
                  >
                    {i + 1}
                    {flagged && <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-[#E8590C]" />}
                  </button>
                </span>
              )
            })}
          </div>
          <button className="btn-ghost min-h-10 px-2.5" disabled={current === qs.length - 1} onClick={() => setCurrent(current + 1)} aria-label="Next question"><ChevronRight className="size-5" /></button>
        </div>
      </footer>

      {confirm && (
        <div className="fixed inset-0 z-50 bg-plum/50 grid place-items-center p-4" onClick={() => setConfirm(false)}>
          <div className="panel p-5 max-w-sm w-full" role="dialog" aria-label="Submit test" onClick={(e) => e.stopPropagation()}>
            <h2 className="display font-bold text-xl">Submit your answers?</h2>
            <p className="text-muted mt-2">
              You’ve answered <b className="text-ink">{answered}</b> of 40.{flags.length ? ` ${flags.length} flagged for review.` : ''} {40 - answered > 0 && 'Unanswered questions count as wrong.'}
            </p>
            <div className="flex gap-2 mt-5">
              <button className="btn-line flex-1" onClick={() => setConfirm(false)}>Keep going</button>
              <button className="btn-primary flex-1" onClick={submit}>Submit</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
