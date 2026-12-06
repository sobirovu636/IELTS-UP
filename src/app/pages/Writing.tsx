import { useRef, useState } from 'react'
import { Send, Square, RotateCcw, Shuffle } from 'lucide-react'
import { streamText } from '../../lib/api'
import { Markdown } from '../../lib/md'
import { markActive, today, useStore } from '../../lib/store'
import { wordCount } from '../../lib/ielts'
import { UpMark } from '../components/Gauge'
import { PageHeader } from '../AppShell'

const TASK2 = [
  'Some people believe that university education should be free for everyone. Others think students should pay for their own studies. Discuss both views and give your own opinion.',
  'In many cities, people are spending more time working from home. Do the advantages of this trend outweigh the disadvantages?',
  'Some say that the best way to reduce traffic in cities is to make public transport free. To what extent do you agree or disagree?',
]

const CHART = { title: 'Share of trips by transport mode in a city, 2004 and 2024 (%)', rows: [['Car', 52, 38], ['Bus', 21, 24], ['Metro', 12, 22], ['Bicycle', 4, 9], ['Walking', 11, 7]] as [string, number, number][] }
const TASK1_PROMPT = `The bar chart below shows the percentage of trips made by different modes of transport in one city in 2004 and 2024. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.`

function Chart() {
  const W = 360, H = 200, pad = 34, bw = 18
  const max = 60
  const step = (W - pad - 10) / CHART.rows.length
  return (
    <figure className="panel p-3 mt-3">
      <figcaption className="text-xs font-semibold text-center mb-1">{CHART.title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H + 30}`} className="w-full h-auto" role="img" aria-label={CHART.rows.map(([m, a, b]) => `${m}: ${a}% in 2004, ${b}% in 2024`).join('; ')}>
        {[0, 20, 40, 60].map((v) => {
          const y = H - (v / max) * (H - 10)
          return (
            <g key={v}>
              <line x1={pad} x2={W - 4} y1={y} y2={y} stroke="var(--color-line)" />
              <text x={pad - 6} y={y + 4} textAnchor="end" fontSize="10" fill="var(--color-muted)">{v}</text>
            </g>
          )
        })}
        {CHART.rows.map(([m, a, b], i) => {
          const x = pad + 10 + i * step
          const ha = (a / max) * (H - 10), hb = (b / max) * (H - 10)
          return (
            <g key={m}>
              <rect x={x} y={H - ha} width={bw} height={ha} fill="#A594FF" rx="3" />
              <rect x={x + bw + 3} y={H - hb} width={bw} height={hb} fill="#5B3DF5" rx="3" />
              <text x={x + bw + 1} y={H + 16} textAnchor="middle" fontSize="10" fill="var(--color-ink)">{m}</text>
            </g>
          )
        })}
      </svg>
      <div className="flex justify-center gap-4 text-xs">
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-glow" /> 2004</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-ultraviolet" /> 2024</span>
      </div>
    </figure>
  )
}

export default function Writing() {
  const { update } = useStore()
  const [task, setTask] = useState<1 | 2>(2)
  const [t2, setT2] = useState(0)
  const [essays, setEssays] = useState<Record<number, string>>(() => JSON.parse(localStorage.getItem('ieltsup.drafts') || '{}'))
  const [result, setResult] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const ctrl = useRef<AbortController | null>(null)
  const started = useRef(Date.now())

  const essay = essays[task] || ''
  const words = wordCount(essay)
  const min = task === 1 ? 150 : 250
  const prompt = task === 1 ? TASK1_PROMPT : TASK2[t2]
  const setEssay = (v: string) => {
    const next = { ...essays, [task]: v }
    setEssays(next)
    localStorage.setItem('ieltsup.drafts', JSON.stringify(next))
  }

  async function check() {
    setError('')
    setResult('')
    setBusy(true)
    ctrl.current = new AbortController()
    let out = ''
    try {
      const chartText = task === 1 ? `\nChart data: ${CHART.rows.map(([m, a, b]) => `${m} ${a}% (2004) → ${b}% (2024)`).join('; ')}` : ''
      await streamText('/api/essay', { task, prompt: prompt + chartText, essay }, (t) => {
        out += t
        setResult(out)
      }, ctrl.current.signal)
      const m = /Band estimate:\s*\**\s*(\d(?:\.\d)?)/i.exec(out)
      if (m) {
        const band = Math.min(9, Math.max(0, parseFloat(m[1])))
        const mins = Math.min(60, (Date.now() - started.current) / 60000)
        update((p) =>
          markActive({
            ...p,
            attempts: [...p.attempts, { skill: 'writing' as const, band, at: Date.now(), label: `Task ${task}` }].slice(-100),
            minutes: { ...p.minutes, [today()]: (p.minutes[today()] || 0) + mins },
          })
        )
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-5 sm:py-8">
      <PageHeader title="Writing" sub="Write, then get band estimates for all four criteria." />
      <div className="flex gap-1.5 mb-4" role="tablist">
        {([1, 2] as const).map((t) => (
          <button key={t} role="tab" aria-selected={task === t} onClick={() => { setTask(t); setResult('') }} className={`chip py-2 px-4 text-sm ${task === t ? 'bg-ultraviolet text-white' : 'bg-surface-2 text-ink'}`}>
            Task {t} · {t === 1 ? '20 min, 150 words' : '40 min, 250 words'}
          </button>
        ))}
      </div>
      <div className="grid lg:grid-cols-2 gap-4 items-start">
        <div className="grid gap-3 min-w-0">
          <div className="panel p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="leading-relaxed">{prompt}</p>
              {task === 2 && (
                <button className="btn-ghost min-h-9 px-2 shrink-0" onClick={() => { setT2((t2 + 1) % TASK2.length); setResult('') }} aria-label="Another prompt">
                  <Shuffle className="size-4" />
                </button>
              )}
            </div>
            {task === 1 && <Chart />}
          </div>
          <textarea
            className="input min-h-[320px] py-3 leading-relaxed"
            placeholder={`Write your Task ${task} answer here…`}
            value={essay}
            onChange={(e) => setEssay(e.target.value)}
            aria-label="Your essay"
          />
          <div className="flex items-center justify-between gap-3">
            <span className={`num text-sm font-semibold ${words >= min ? 'text-good' : 'text-muted'}`}>{words} / {min} words</span>
            {busy ? (
              <button className="btn-line" onClick={() => ctrl.current?.abort()}><Square className="size-4" /> Stop</button>
            ) : (
              <button className="btn-primary" onClick={check} disabled={words < 30}><Send className="size-4" /> Check my essay</button>
            )}
          </div>
        </div>
        <div className="panel p-5 min-w-0 lg:sticky lg:top-6">
          {!result && !busy && !error && (
            <div className="text-center py-10 text-muted">
              <UpMark size={48} className="mx-auto" />
              <p className="mt-3">Your feedback will appear here: four criteria bands, top fixes, and a band-8 paragraph.</p>
            </div>
          )}
          {busy && !result && (
            <div className="flex items-center gap-3 text-muted"><UpMark size={32} thinking /> Reading your essay…</div>
          )}
          {result && <Markdown text={result} />}
          {error && <p className="text-bad bg-bad-soft rounded-xl px-3 py-2 text-sm" role="alert">{error}</p>}
          {result && !busy && (
            <button className="btn-ghost mt-4 text-sm" onClick={check}><RotateCcw className="size-4" /> Check again</button>
          )}
          <p className="text-xs text-muted mt-4">All bands are estimates, not official IELTS scores.</p>
        </div>
      </div>
    </div>
  )
}
