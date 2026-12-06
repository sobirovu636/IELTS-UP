import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { BookOpen, Check, Clock, Headphones, Lock, Mic, PenLine, Play, RotateCcw } from 'lucide-react'
import { useStore } from '../../lib/store'
import { fmtBand } from '../../lib/ielts'
import { FULL_STEPS, getFull, nextStep, overall, runUrl, startFull, type FullState } from '../../lib/fulltest'
import { PageHeader } from '../AppShell'

const ICON = { listening: Headphones, reading: BookOpen, writing: PenLine }

export default function FullTest() {
  const nav = useNavigate()
  const { progress } = useStore()
  const [state, setState] = useState<FullState | null>(() => getFull())
  const next = nextStep(state)
  const done = !!state && !next
  const lastSpeaking = [...progress.attempts].reverse().find((a) => a.skill === 'speaking')?.band ?? null
  const b = state?.bands || {}
  const total = FULL_STEPS.reduce((s, x) => s + x.minutes, 0)

  function begin() {
    const s = startFull()
    setState(s)
    nav(runUrl(FULL_STEPS[0]))
  }

  return (
    <div>
      <PageHeader title="Full practice test" sub="Listening, Reading and Writing in one sitting, in the same order as test day." />

      {done ? (
        <div className="scope-dark bg-plum rounded-3xl p-5 sm:p-7 mb-5">
          <div className="text-white/70 text-sm">Your full test result</div>
          <div className="flex flex-wrap items-end gap-6 mt-2">
            <div>
              <div className="text-zest text-sm font-semibold">Overall band</div>
              <div className="num text-white text-6xl font-extrabold">{fmtBand(overall([b.listening, b.reading, b.writing, lastSpeaking]))}</div>
            </div>
            <div className="grid grid-cols-4 gap-2 flex-1 min-w-[260px]">
              {([['Listening', b.listening], ['Reading', b.reading], ['Writing', b.writing], ['Speaking', lastSpeaking]] as const).map(([k, v]) => (
                <div key={k} className="rounded-2xl bg-white/10 p-3">
                  <div className="text-white/70 text-xs">{k}</div>
                  <div className="num text-white text-2xl font-bold">{fmtBand(v)}</div>
                </div>
              ))}
            </div>
          </div>
          <p className="text-white/70 text-sm mt-4">
            {lastSpeaking == null ? 'No speaking score yet, so the overall band uses three skills. ' : 'Speaking uses your latest Speaking Lab score. '}
            All bands are estimates, not official scores.
          </p>
          <div className="flex flex-wrap gap-2 mt-5">
            {lastSpeaking == null && <Link to="/app/speaking" className="btn-zest"><Mic className="size-4" /> Do a speaking practice</Link>}
            <button className="btn min-h-11 text-white border border-white/25 hover:bg-white/10" onClick={begin}><RotateCcw className="size-4" /> Start a new full test</button>
          </div>
        </div>
      ) : (
        <div className="panel p-5 sm:p-6 mb-5">
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
            <span className="flex items-center gap-1.5"><Clock className="size-4" /> About {Math.floor(total / 60)} h {total % 60} min</span>
            <span>Exam mode: strict timers, answers at the end</span>
            <span>Take a break between sections if you need one</span>
          </div>
          <p className="mt-3">Speaking is a separate face-to-face test on the real exam, so here it comes from your latest <Link to="/app/speaking" className="text-brand font-semibold">Speaking Lab</Link> score.</p>
          {!state && <button className="btn-primary mt-4" onClick={begin}><Play className="size-4" /> Start the full test</button>}
        </div>
      )}

      <ol className="grid gap-3">
        {FULL_STEPS.map((st, i) => {
          const Icon = ICON[st.skill]
          const band = b[st.skill]
          const isNext = !!state && next?.skill === st.skill
          return (
            <li key={st.skill} className={`panel p-4 flex items-center gap-4 ${isNext ? 'border-ultraviolet' : ''}`}>
              <span className={`size-11 rounded-2xl grid place-items-center shrink-0 ${band != null ? 'bg-good-soft text-good' : isNext ? 'bg-ultraviolet text-white' : 'bg-surface-2 text-muted'}`}>
                {band != null ? <Check className="size-5" /> : <Icon className="size-5" />}
              </span>
              <div className="flex-1 min-w-0">
                <div className="font-bold">{i + 1}. {st.label}</div>
                <div className="text-sm text-muted">{st.minutes} minutes{st.skill === 'listening' ? ' · 4 parts, 40 questions' : st.skill === 'reading' ? ' · 3 passages, 40 questions' : ' · Task 1 and Task 2'}</div>
              </div>
              {band != null ? (
                <span className="chip bg-brand-soft text-brand num">Band {fmtBand(band)}</span>
              ) : isNext ? (
                <button className="btn-primary min-h-10" onClick={() => nav(runUrl(st))}>Start</button>
              ) : state ? (
                <Lock className="size-4 text-muted" aria-label="Locked" />
              ) : null}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
