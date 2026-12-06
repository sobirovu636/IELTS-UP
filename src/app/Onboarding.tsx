import { useState } from 'react'
import { useNavigate } from 'react-router'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { fmtBand } from '../lib/ielts'
import { Logo } from './components/Gauge'

const LEVELS = [
  { v: 4, label: 'Beginner', hint: 'I find most texts hard (about 4.0)' },
  { v: 5, label: 'Intermediate', hint: 'I understand the main ideas (about 5.0)' },
  { v: 6, label: 'Upper-intermediate', hint: 'I can read most texts (about 6.0)' },
  { v: 7, label: 'Advanced', hint: 'I want to polish (7.0+)' },
]

export default function Onboarding() {
  const { user, saveProfile } = useAuth()
  const nav = useNavigate()
  const [step, setStep] = useState(0)
  const [module, setModule] = useState<'academic' | 'general'>('academic')
  const [level, setLevel] = useState(5)
  const [target, setTarget] = useState(7)
  const [examDate, setExamDate] = useState('')
  const [minutes, setMinutes] = useState(30)
  const [busy, setBusy] = useState(false)

  const steps = [
    {
      title: 'Which test are you taking?',
      body: (
        <div className="grid gap-3">
          {(['academic', 'general'] as const).map((m) => (
            <Choice key={m} on={module === m} onClick={() => setModule(m)} title={m === 'academic' ? 'Academic' : 'General Training'} hint={m === 'academic' ? 'For university study and professional registration' : 'For work, migration and secondary education'} />
          ))}
        </div>
      ),
    },
    {
      title: 'Where are you now?',
      body: (
        <div className="grid gap-3">
          {LEVELS.map((l) => (
            <Choice key={l.v} on={level === l.v} onClick={() => setLevel(l.v)} title={l.label} hint={l.hint} />
          ))}
        </div>
      ),
    },
    {
      title: 'What band do you need?',
      body: (
        <div className="panel p-6 text-center">
          <div className="num text-6xl font-bold text-brand">{fmtBand(target)}</div>
          <input type="range" min={4} max={9} step={0.5} value={target} onChange={(e) => setTarget(+e.target.value)} className="w-full mt-6 accent-[#5B3DF5] h-8" aria-label="Target band" />
          <div className="flex justify-between text-xs text-muted num"><span>4.0</span><span>9.0</span></div>
        </div>
      ),
    },
    {
      title: 'When is your exam?',
      body: (
        <div className="grid gap-3">
          <input type="date" className="input" value={examDate} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setExamDate(e.target.value)} aria-label="Exam date" />
          <button className="btn-line" onClick={() => setExamDate('')}>I haven’t booked yet</button>
        </div>
      ),
    },
    {
      title: 'How much time per day?',
      body: (
        <div className="grid grid-cols-2 gap-3">
          {[10, 20, 30, 60].map((m) => (
            <Choice key={m} on={minutes === m} onClick={() => setMinutes(m)} title={`${m} min`} hint={m <= 10 ? 'Casual' : m <= 20 ? 'Regular' : m <= 30 ? 'Serious' : 'Intense'} />
          ))}
        </div>
      ),
    },
  ]

  async function finish() {
    setBusy(true)
    try {
      await saveProfile({ module, level, targetBand: target, examDate: examDate || null, dailyMinutes: minutes, theme: 'system' })
      nav('/app', { replace: true })
    } finally {
      setBusy(false)
    }
  }

  const last = step === steps.length - 1
  return (
    <div className="min-h-dvh flex flex-col max-w-lg mx-auto px-5 py-6">
      <div className="flex items-center justify-between">
        <Logo />
        <span className="text-sm text-muted num">{step + 1} / {steps.length}</span>
      </div>
      <div className="h-1.5 bg-line rounded-full mt-5 overflow-hidden">
        <motion.div className="h-full bg-ultraviolet rounded-full" animate={{ width: `${((step + 1) / steps.length) * 100}%` }} />
      </div>
      <p className="text-muted mt-8">{step === 0 ? `Hi ${user?.name?.split(' ')[0] || 'there'}! Let’s set up your plan.` : ' '}</p>
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.18 }} className="flex-1">
          <h1 className="display text-3xl font-extrabold mt-1 mb-6">{steps[step].title}</h1>
          {steps[step].body}
        </motion.div>
      </AnimatePresence>
      <div className="flex gap-3 mt-8 pb-safe">
        {step > 0 && (
          <button className="btn-line" onClick={() => setStep(step - 1)} aria-label="Back">
            <ArrowLeft className="size-4" />
          </button>
        )}
        <button className="btn-primary flex-1" disabled={busy} onClick={() => (last ? finish() : setStep(step + 1))}>
          {last ? (busy ? 'Saving…' : 'Start practising') : 'Continue'} <ArrowRight className="size-4" />
        </button>
      </div>
    </div>
  )
}

function Choice({ on, onClick, title, hint }: { on: boolean; onClick: () => void; title: string; hint: string }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={`text-left rounded-2xl border p-4 transition ${on ? 'border-ultraviolet bg-brand-soft ring-2 ring-ultraviolet/25' : 'border-line bg-surface hover:border-ultraviolet/50'}`}
    >
      <div className="font-bold">{title}</div>
      <div className="text-sm text-muted mt-0.5">{hint}</div>
    </button>
  )
}
