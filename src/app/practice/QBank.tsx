import { useState } from 'react'
import { Link } from 'react-router'
import { Play, Bookmark } from 'lucide-react'
import { useBank } from '../../lib/bank'
import { useStore } from '../../lib/store'
import { TYPE_LABEL } from '../../lib/ielts'
import type { QType } from '../../lib/types'
import { PageHeader } from '../AppShell'

const TYPES = Object.keys(TYPE_LABEL) as QType[]

export default function QBank() {
  const bank = useBank()
  const { progress } = useStore()
  const [type, setType] = useState<QType | 'all'>('all')
  const [difficulty, setDifficulty] = useState('all')
  const [status, setStatus] = useState('all')
  const [order, setOrder] = useState('in-order')

  const params = new URLSearchParams()
  if (type !== 'all') params.set('type', type)
  if (difficulty !== 'all') params.set('difficulty', difficulty)
  if (status !== 'all') params.set('filter', status)
  if (order === 'random') params.set('order', 'random')

  const matching = (bank || []).filter((q) => {
    const a = progress.answers[q.id]
    return (
      (type === 'all' || q.type === type) &&
      (difficulty === 'all' || String(q.difficulty) === difficulty) &&
      (status === 'all' ||
        (status === 'new' && !a) ||
        (status === 'correct' && a?.correct) ||
        (status === 'incorrect' && a && !a.correct) ||
        (status === 'saved' && progress.saved.includes(q.id)))
    )
  }).length

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-5 sm:py-8">
      <PageHeader title="Reading practice" sub="Practise by question type. Every answer shows its evidence." />

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
        {TYPES.map((t) => {
          const qs = (bank || []).filter((q) => q.type === t)
          const done = qs.filter((q) => progress.answers[q.id]).length
          const right = qs.filter((q) => progress.answers[q.id]?.correct).length
          return (
            <button key={t} onClick={() => setType(type === t ? 'all' : t)} className={`panel p-4 text-left transition ${type === t ? 'border-ultraviolet ring-2 ring-ultraviolet/25' : 'hover:border-ultraviolet/50'}`} aria-pressed={type === t}>
              <div className="font-bold">{TYPE_LABEL[t]}</div>
              <div className="text-sm text-muted mt-0.5">
                {qs.length} questions · {done ? `${Math.round((right / done) * 100)}% correct` : 'not started'}
              </div>
              <div className="h-1.5 bg-line rounded-full mt-3 overflow-hidden">
                <div className="h-full bg-ultraviolet" style={{ width: `${qs.length ? (done / qs.length) * 100 : 0}%` }} />
              </div>
            </button>
          )
        })}
      </div>

      <div className="panel p-4 grid gap-4">
        <Seg label="Difficulty" value={difficulty} onChange={setDifficulty} options={[['all', 'All'], ['1', 'Easy'], ['2', 'Medium'], ['3', 'Hard']]} />
        <Seg label="Status" value={status} onChange={setStatus} options={[['all', 'All'], ['new', 'New'], ['correct', 'Correct'], ['incorrect', 'Wrong'], ['saved', 'Saved']]} />
        <Seg label="Order" value={order} onChange={setOrder} options={[['in-order', 'In order'], ['random', 'Random']]} />
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-sm text-muted">
            <span className="num font-bold text-ink">{matching}</span> question{matching === 1 ? '' : 's'} match
            {type !== 'all' && <> · {TYPE_LABEL[type]}</>}
          </span>
          <div className="flex gap-2">
            <Link to="/app/practice/run?filter=saved" className="btn-line">
              <Bookmark className="size-4" /> Saved ({progress.saved.length})
            </Link>
            <Link to={`/app/practice/run?${params}`} className={`btn-primary ${matching ? '' : 'opacity-50 pointer-events-none'}`} aria-disabled={!matching}>
              <Play className="size-4" /> Start
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

function Seg({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <div>
      <div className="text-sm font-semibold mb-1.5">{label}</div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
        {options.map(([v, l]) => (
          <button key={v} onClick={() => onChange(v)} aria-pressed={value === v} className={`chip py-2 px-3.5 text-sm ${value === v ? 'bg-ultraviolet text-white' : 'bg-surface-2 text-ink hover:bg-brand-soft'}`}>
            {l}
          </button>
        ))}
      </div>
    </div>
  )
}
