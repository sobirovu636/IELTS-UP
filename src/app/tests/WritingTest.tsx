import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ArrowRight, Clock, Loader2, RotateCcw, X } from 'lucide-react'
import { streamText } from '../../lib/api'
import { Markdown } from '../../lib/md'
import { markActive, today, useStore } from '../../lib/store'
import { fmtBand, roundBand, wordCount } from '../../lib/ielts'
import { setFullBand } from '../../lib/fulltest'
import { BarChart, chartText, type ChartData } from '../components/BarChart'

interface Task { task: 1 | 2; minWords: number; suggestedMinutes: number; prompt: string; chart?: ChartData }
interface Mock { id: string; title: string; minutes: number; tasks: Task[] }
interface Saved { endsAt: number; text: Record<number, string> }
interface Mark { band: number | null; feedback: string; error?: string }

const bandOf = (s: string) => {
  const m = /Band estimate:\s*\**\s*(\d(?:\.\d)?)/i.exec(s)
  return m ? Math.min(9, Math.max(0, parseFloat(m[1]))) : null
}

export default function WritingTest() {
  const [sp] = useSearchParams()
  const id = sp.get('id') || ''
  const mode = sp.get('mode') === 'practice' ? 'practice' : 'exam'
  const full = sp.get('full') === '1'
  const nav = useNavigate()
  const { update } = useStore()
  const key = `ieltsup.mock.${id}`
  const [mock, setMock] = useState<Mock | null>(null)
  const [saved, setSaved] = useState<Saved | null>(null)
  const [tab, setTab] = useState<1 | 2>(1)
  const [now, setNow] = useState(Date.now())
  const [stage, setStage] = useState<'writing' | 'marking' | 'done'>('writing')
  const [marks, setMarks] = useState<Record<number, Mark>>({})
  const [view, setView] = useState<1 | 2>(1)
  const [confirm, setConfirm] = useState(false)
  const started = useRef(Date.now())
  const ctrl = useRef<AbortController | null>(null)

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}mocks/${id}.json`).then((r) => r.json()).then((m: Mock) => {
      setMock(m)
      let s: Saved | null = null
      try { s = JSON.parse(localStorage.getItem(key) || 'null') } catch { /* ignore */ }
      setSaved(s && s.endsAt ? s : { endsAt: Date.now() + m.minutes * 60_000, text: {} })
    })
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => { clearInterval(t); ctrl.current?.abort() }
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (saved && stage === 'writing') localStorage.setItem(key, JSON.stringify(saved))
  }, [saved]) // eslint-disable-line react-hooks/exhaustive-deps

  const remaining = saved ? Math.max(0, saved.endsAt - now) : 0
  useEffect(() => {
    if (mode === 'exam' && saved && remaining === 0 && stage === 'writing') submit()
  }, [remaining]) // eslint-disable-line react-hooks/exhaustive-deps

  async function submit() {
    if (!mock || !saved) return
    setConfirm(false)
    setStage('marking')
    localStorage.removeItem(key)
    window.scrollTo(0, 0)
    ctrl.current = new AbortController()
    const res: Record<number, Mark> = {}
    for (const t of mock.tasks) {
      const essay = saved.text[t.task] || ''
      if (wordCount(essay) < 30) {
        res[t.task] = { band: wordCount(essay) ? 2 : 0, feedback: '', error: 'Not enough writing to mark. A task under 30 words scores very low.' }
        setMarks({ ...res })
        continue
      }
      let out = ''
      try {
        await streamText('/api/essay', { task: t.task, prompt: t.prompt + (t.chart ? chartText(t.chart) : ''), essay }, (x) => {
          out += x
          setMarks({ ...res, [t.task]: { band: null, feedback: out } })
        }, ctrl.current.signal)
        res[t.task] = { band: bandOf(out), feedback: out }
      } catch (e) {
        res[t.task] = { band: null, feedback: out, error: (e as Error).message }
      }
      setMarks({ ...res })
    }
    const t1 = res[1]?.band, t2 = res[2]?.band
    // Task 2 counts twice as much as Task 1.
    const band = t1 != null && t2 != null ? roundBand((t1 + 2 * t2) / 3) : null
    if (band != null) {
      if (full) setFullBand('writing', band)
      update((p) => markActive({
        ...p,
        attempts: [...p.attempts, { skill: 'writing' as const, band, at: Date.now(), label: mock.id }].slice(-100),
        minutes: { ...p.minutes, [today()]: (p.minutes[today()] || 0) + Math.min(mock.minutes, (Date.now() - started.current) / 60000) },
      }))
    }
    setStage('done')
  }

  if (!mock || !saved) return <div className="p-8 text-muted">Loading test…</div>

  // ---------- Marking / results ----------
  if (stage !== 'writing') {
    const t1 = marks[1]?.band, t2 = marks[2]?.band
    const band = t1 != null && t2 != null ? roundBand((t1 + 2 * t2) / 3) : null
    const m = marks[view]
    return (
      <div className="min-h-dvh bg-bg">
        <div className="scope-dark bg-plum">
          <div className="mx-auto max-w-4xl px-5 py-8 sm:py-12">
            <Link to="/app/tests?tab=writing" className="text-white/75 text-sm hover:text-white">← Back to tests</Link>
            <h1 className="display text-white text-3xl sm:text-4xl font-extrabold mt-3">{mock.title}</h1>
            <div className="grid grid-cols-3 gap-3 mt-6 max-w-lg">
              <div className="rounded-2xl bg-zest p-4">
                <div className="text-plum/80 text-sm font-semibold">Writing band</div>
                <div className="num text-plum text-4xl font-bold">{stage === 'marking' ? <Loader2 className="size-8 animate-spin mt-1" /> : fmtBand(band)}</div>
              </div>
              {[1, 2].map((n) => (
                <div key={n} className="rounded-2xl bg-white/10 p-4">
                  <div className="text-white/70 text-sm">Task {n}</div>
                  <div className="num text-white text-3xl font-bold">{marks[n]?.band != null ? fmtBand(marks[n].band) : marks[n] && !marks[n].error ? '…' : '–'}</div>
                </div>
              ))}
            </div>
            <p className="text-white/70 text-sm mt-4">{stage === 'marking' ? 'The examiner is marking your answers. This takes about a minute.' : 'Task 2 counts twice as much as Task 1. Bands are estimates, not official scores.'}</p>
          </div>
        </div>
        <div className="mx-auto max-w-4xl px-4 sm:px-5 py-6">
          <div className="flex gap-1.5 mb-4" role="tablist">
            {([1, 2] as const).map((n) => (
              <button key={n} role="tab" aria-selected={view === n} onClick={() => setView(n)} className={`chip py-2 px-4 text-sm ${view === n ? 'bg-ultraviolet text-white' : 'bg-surface-2 text-ink'}`}>Task {n} feedback</button>
            ))}
          </div>
          <div className="panel p-5">
            {m?.error && <p className="text-bad font-semibold mb-3">{m.error}</p>}
            {m?.feedback ? <div className="md"><Markdown text={m.feedback} /></div> : !m?.error && <p className="text-muted flex items-center gap-2"><Loader2 className="size-4 animate-spin" /> Waiting for the examiner…</p>}
            <details className="mt-5">
              <summary className="text-sm font-semibold text-brand cursor-pointer">Show what you wrote ({wordCount(saved.text[view] || '')} words)</summary>
              <p className="whitespace-pre-wrap text-sm mt-2 text-muted">{saved.text[view] || '(blank)'}</p>
            </details>
          </div>
          {stage === 'done' && (
            <div className="flex flex-wrap gap-2 mt-6">
              {full ? (
                <Link to="/app/tests/full" className="btn-primary">See your full test result <ArrowRight className="size-4" /></Link>
              ) : (
                <button className="btn-primary" onClick={() => nav(0)}><RotateCcw className="size-4" /> Try again</button>
              )}
              <Link to="/app" className="btn-line">Dashboard</Link>
            </div>
          )}
        </div>
      </div>
    )
  }

  // ---------- Writing ----------
  const task = mock.tasks.find((t) => t.task === tab)!
  const text = saved.text[tab] || ''
  const words = wordCount(text)
  const mm = Math.floor(remaining / 60000), ss = Math.floor((remaining % 60000) / 1000)
  const setText = (v: string) => setSaved((s) => (s ? { ...s, text: { ...s.text, [tab]: v } } : s))
  return (
    <div className="min-h-dvh bg-bg flex flex-col">
      <header className="sticky top-0 z-20 bg-surface border-b border-line px-3 sm:px-5 h-14 flex items-center gap-2">
        <button className="btn-ghost min-h-10 px-2.5" onClick={() => nav(full ? '/app/tests/full' : '/app/tests?tab=writing')} aria-label="Leave test"><X className="size-5" /></button>
        <div className="min-w-0 flex-1">
          <div className="font-bold truncate text-sm sm:text-base">{full ? 'Full test · Writing' : mock.title}</div>
          <div className="text-xs text-muted">{mode === 'exam' ? 'Exam mode' : 'Practice mode'}</div>
        </div>
        {mode === 'exam' && (
          <span className={`chip num ${remaining < 5 * 60_000 ? 'bg-bad-soft text-bad' : 'bg-surface-2 text-ink'}`}><Clock className="size-4" /> {mm}:{String(ss).padStart(2, '0')}</span>
        )}
        <button className="btn-primary min-h-10" onClick={() => setConfirm(true)}>Submit</button>
      </header>

      <div className="px-3 sm:px-5 pt-3 flex gap-1.5" role="tablist">
        {mock.tasks.map((t) => {
          const w = wordCount(saved.text[t.task] || '')
          return (
            <button key={t.task} role="tab" aria-selected={tab === t.task} onClick={() => setTab(t.task)} className={`chip py-2 px-4 text-sm ${tab === t.task ? 'bg-ultraviolet text-white' : 'bg-surface-2 text-ink'}`}>
              Task {t.task} <span className={`num ${tab === t.task ? 'text-white/80' : w >= t.minWords ? 'text-good' : 'text-muted'}`}>· {w}w</span>
            </button>
          )
        })}
      </div>

      <div className="flex-1 grid md:grid-cols-2 gap-4 p-3 sm:p-5">
        <section className="panel p-4 sm:p-5 self-start">
          <div className="text-xs font-semibold text-brand uppercase tracking-wide">Writing Task {task.task} · about {task.suggestedMinutes} minutes</div>
          <p className="mt-2 leading-relaxed">{task.prompt}</p>
          {task.chart && <BarChart data={task.chart} />}
          <p className="text-sm text-muted mt-3">Write at least {task.minWords} words.</p>
        </section>
        <section className="flex flex-col">
          <label htmlFor="answer" className="sr-only">Your answer for Task {task.task}</label>
          <textarea id="answer" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} placeholder={`Write your Task ${task.task} answer here…`}
            className="input flex-1 min-h-[50dvh] md:min-h-[60dvh] leading-relaxed p-4 resize-none" />
          <div className="flex justify-between text-sm mt-2">
            <span className={words >= task.minWords ? 'text-good font-semibold' : 'text-muted'}>{words} / {task.minWords} words</span>
            {tab === 1 && <button className="text-brand font-semibold" onClick={() => setTab(2)}>Go to Task 2 →</button>}
          </div>
        </section>
      </div>

      {confirm && (
        <div className="fixed inset-0 z-40 bg-plum/50 grid place-items-center p-4" onClick={() => setConfirm(false)}>
          <div role="dialog" aria-label="Submit writing" className="bg-surface rounded-3xl p-5 w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
            <div className="display font-bold text-xl">Submit both tasks?</div>
            <p className="text-muted text-sm mt-2">
              Task 1: {wordCount(saved.text[1] || '')} words · Task 2: {wordCount(saved.text[2] || '')} words. You can’t edit after this.
            </p>
            <div className="flex gap-2 mt-4">
              <button className="btn-primary flex-1" onClick={submit}>Submit</button>
              <button className="btn-line flex-1" onClick={() => setConfirm(false)}>Keep writing</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
