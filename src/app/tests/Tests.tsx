import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, BookOpen, Clock, Headphones, PenLine, Timer, X, ShieldCheck, Lightbulb } from 'lucide-react'
import { useStore } from '../../lib/store'
import { fmtBand } from '../../lib/ielts'
import { PageHeader } from '../AppShell'
import { getFull, nextStep } from '../../lib/fulltest'

export interface MockEntry {
  id: string
  skill: 'reading' | 'listening' | 'writing'
  title: string
  passages: number
  questions: number
  tasks?: number
  minutes: number
  status: string
}

export function useMockIndex() {
  const [list, setList] = useState<MockEntry[] | null>(null)
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}mocks/index.json`).then((r) => r.json()).then(setList).catch(() => setList([]))
  }, [])
  return list
}

type Tab = 'reading' | 'listening' | 'writing'

export default function Tests() {
  const list = useMockIndex()
  const { progress } = useStore()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const qTab = params.get('tab') as Tab | null
  const [tab, setTab] = useState<Tab>(qTab && ['reading', 'listening', 'writing'].includes(qTab) ? qTab : 'reading')
  useEffect(() => { if (qTab && ['reading', 'listening', 'writing'].includes(qTab)) setTab(qTab) }, [qTab])
  const [picked, setPicked] = useState<MockEntry | null>(null)
  const [full] = useState(() => getFull())
  const fullNext = nextStep(full)

  const items = (list || []).filter((m) => m.skill === tab)
  const lastFor = (id: string) => [...progress.attempts].reverse().find((a) => a.label === id)
  const inProgress = (id: string) => {
    try {
      return !!localStorage.getItem(`ieltsup.mock.${id}`)
    } catch {
      return false
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-5 sm:py-8">
      <PageHeader title="Tests" sub="Full, timed practice tests that look and feel like the computer-delivered IELTS." />

      <Link to="/app/tests/full" className="scope-dark bg-plum rounded-3xl p-5 sm:p-6 mb-6 flex items-center gap-4 hover:ring-2 hover:ring-glow transition">
        <span className="size-12 rounded-2xl bg-zest text-plum grid place-items-center shrink-0"><Timer className="size-6" /></span>
        <span className="flex-1 min-w-0">
          <span className="display text-white font-bold text-xl block">{full ? (fullNext ? 'Continue your full test' : 'Your full test result') : 'Full practice test'}</span>
          <span className="text-white/75 text-sm block">{full && fullNext ? `Next: ${fullNext.label}` : 'Listening, Reading and Writing back to back, about 2 h 30 min, with an overall band.'}</span>
        </span>
        <ArrowRight className="size-5 text-zest shrink-0" />
      </Link>
      <div className="flex gap-1.5 mb-5" role="tablist">
        {([
          ['reading', 'Reading', BookOpen],
          ['listening', 'Listening', Headphones],
          ['writing', 'Writing', PenLine],
        ] as const).map(([k, l, Icon]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`chip py-2 px-4 text-sm ${tab === k ? 'bg-ultraviolet text-white' : 'bg-surface-2 text-ink hover:bg-brand-soft'}`}>
            <Icon className="size-4" /> {l}
          </button>
        ))}
      </div>

      {!list ? (
        <div className="panel h-40 animate-pulse" />
      ) : !items.length ? (
        <div className="panel p-8 text-center text-muted">No {tab} tests yet.</div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {items.map((m) => {
            const last = lastFor(m.id)
            return (
              <button key={m.id} onClick={() => setPicked(m)} className="panel p-5 text-left hover:border-ultraviolet/50 transition">
                <div className="flex items-start justify-between gap-2">
                  <div className="display font-bold text-lg">{m.title}</div>
                  {inProgress(m.id) ? (
                    <span className="chip bg-zest text-plum">In progress</span>
                  ) : last ? (
                    <span className="chip bg-brand-soft text-brand">Last: {fmtBand(last.band)}</span>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted mt-2">
                  {m.passages > 0 && <span>{m.passages} {m.skill === 'listening' ? 'parts' : 'passages'}</span>}
                  {m.tasks ? <span>{m.tasks} tasks</span> : <span>{m.questions} questions</span>}
                  <span className="flex items-center gap-1"><Clock className="size-3.5" /> {m.minutes} min</span>
                </div>
                <p className="text-brand font-semibold text-sm mt-4">Start test →</p>
              </button>
            )
          })}
        </div>
      )}

      <AnimatePresence>
        {picked && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-plum/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setPicked(null)} />
            <motion.div
              role="dialog"
              aria-label={`Start ${picked.title}`}
              className="fixed z-50 inset-x-0 bottom-0 md:inset-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-[440px] bg-surface rounded-t-3xl md:rounded-3xl p-5 pb-safe"
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="display font-bold text-xl">{picked.title}</span>
                <button className="btn-ghost min-h-10 px-2.5" onClick={() => setPicked(null)} aria-label="Close"><X className="size-5" /></button>
              </div>
              <p className="text-muted text-sm mb-4">{picked.tasks ? `${picked.tasks} tasks` : `${picked.questions} questions`} · {picked.minutes} minutes</p>
              <div className="grid gap-2">
                <button className="panel p-4 text-left hover:border-ultraviolet transition flex gap-3" onClick={() => nav(`/app/tests/${picked.skill}/run?id=${picked.id}&mode=exam`)}>
                  <ShieldCheck className="size-6 text-brand shrink-0" />
                  <span>
                    <span className="font-bold block">Exam mode</span>
                    <span className="text-sm text-muted">Strict timer. No answers until you submit. Just like test day.</span>
                  </span>
                </button>
                <button className="panel p-4 text-left hover:border-ultraviolet transition flex gap-3" onClick={() => nav(`/app/tests/${picked.skill}/run?id=${picked.id}&mode=practice`)}>
                  <Lightbulb className="size-6 text-brand shrink-0" />
                  <span>
                    <span className="font-bold block">Practice mode</span>
                    <span className="text-sm text-muted">Check answers as you go, see the evidence, and take your time.</span>
                  </span>
                </button>
              </div>
              <p className="text-xs text-muted mt-4 flex items-center gap-1.5"><Timer className="size-3.5" /> Your progress is saved if you leave and come back.</p>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
