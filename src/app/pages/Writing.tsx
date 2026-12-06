import { useRef, useState } from 'react'
import { Send, Square, RotateCcw, Shuffle } from 'lucide-react'
import { streamText } from '../../lib/api'
import { Markdown } from '../../lib/md'
import { markActive, today, useStore } from '../../lib/store'
import { wordCount } from '../../lib/ielts'
import { UpMark } from '../components/Gauge'
import { PageHeader } from '../AppShell'
import { BarChart, chartText, type ChartData } from '../components/BarChart'

const TASK2 = [
  'Some people believe that university education should be free for everyone. Others think students should pay for their own studies. Discuss both views and give your own opinion.',
  'In many cities, people are spending more time working from home. Do the advantages of this trend outweigh the disadvantages?',
  'Some say that the best way to reduce traffic in cities is to make public transport free. To what extent do you agree or disagree?',
]

const CHART: ChartData = { title: 'Share of trips by transport mode in a city, 2004 and 2024', series: ['2004', '2024'], unit: '%', rows: [['Car', 52, 38], ['Bus', 21, 24], ['Metro', 12, 22], ['Bicycle', 4, 9], ['Walking', 11, 7]] }
const TASK1_PROMPT = `The bar chart below shows the percentage of trips made by different modes of transport in one city in 2004 and 2024. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.`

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
      await streamText('/api/essay', { task, prompt: prompt + (task === 1 ? chartText(CHART) : ''), essay }, (t) => {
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
            {task === 1 && <BarChart data={CHART} />}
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
