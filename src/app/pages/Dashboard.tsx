import { Link } from 'react-router'
import { ArrowRight, BookOpen, Bot, CalendarDays, Flame, PenLine, Timer } from 'lucide-react'
import { useAuth } from '../../lib/auth'
import { streak, today, useStore } from '../../lib/store'
import { fmtBand, practiceBand, roundBand } from '../../lib/ielts'
import { BandGauge, UpMark } from '../components/Gauge'
import { useBank } from '../../lib/bank'

export function useBands() {
  const { progress } = useStore()
  const recs = Object.values(progress.answers)
  const lastMock = [...progress.attempts].reverse().find((a) => a.skill === 'reading')
  const reading = lastMock ? lastMock.band : practiceBand(recs.filter((r) => r.correct).length, recs.length)
  const writingAttempts = progress.attempts.filter((a) => a.skill === 'writing').slice(-3)
  const writing = writingAttempts.length ? roundBand(writingAttempts.reduce((s, a) => s + a.band, 0) / writingAttempts.length) : null
  const sp = progress.attempts.filter((a) => a.skill === 'speaking').slice(-3)
  const speaking = sp.length ? roundBand(sp.reduce((s, a) => s + a.band, 0) / sp.length) : null
  const ls = [...progress.attempts].reverse().find((a) => a.skill === 'listening')
  const listening = ls ? ls.band : null
  const known = [reading, listening, writing, speaking].filter((b): b is number => b != null)
  const overall = known.length ? roundBand(known.reduce((a, b) => a + b, 0) / known.length) : null
  return { reading, writing, listening, speaking, overall }
}

function greeting() {
  const h = new Date().getHours()
  return h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export default function Dashboard() {
  const { user } = useAuth()
  const { progress } = useStore()
  const bank = useBank()
  const p = user!.profile!
  const bands = useBands()
  const s = streak(progress.days)
  const mins = Math.round(progress.minutes[today()] || 0)
  const answeredToday = Object.values(progress.answers).filter((a) => new Date(a.at).toISOString().slice(0, 10) === today()).length
  const goalPct = Math.min(100, Math.round((mins / p.dailyMinutes) * 100))
  const daysLeft = p.examDate ? Math.ceil((new Date(p.examDate).getTime() - Date.now()) / 86_400_000) : null
  const unanswered = bank ? bank.filter((q) => !progress.answers[q.id]).length : null
  const wrong = Object.values(progress.answers).filter((a) => !a.correct).length
  const first = user!.name.split(' ')[0]

  const tip =
    bands.reading == null
      ? `Answer at least 5 Reading questions and I’ll give you your first band estimate.`
      : bands.reading >= p.targetBand
        ? `Your Reading estimate is at your target. Try a Writing task next to balance your skills.`
        : wrong > 0
          ? `You have ${wrong} mistake${wrong > 1 ? 's' : ''} to review. Retrying them is the fastest way up.`
          : `Keep going: ${unanswered ?? 'more'} new questions are waiting.`

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-5 sm:py-8 grid gap-4">
      {/* Hero */}
      <section className="scope-dark bg-plum rounded-3xl p-5 sm:p-7 grid md:grid-cols-[minmax(0,1fr)_260px] gap-6 relative overflow-hidden">
        <div className="absolute -top-24 -right-20 size-80 rounded-full bg-ultraviolet/40 blur-[90px]" aria-hidden />
        <div className="relative min-w-0">
          <div className="flex items-center gap-3">
            <UpMark size={40} />
            <p className="text-white/75 text-sm">{greeting()},</p>
          </div>
          <h1 className="display text-white text-3xl sm:text-4xl font-extrabold mt-3">{first}, let’s go up today.</h1>
          <p className="text-white/80 mt-3 max-w-lg">{tip}</p>
          <div className="flex flex-wrap gap-2 mt-5">
            <Link to="/app/practice/run" className="btn-zest">
              Continue practice <ArrowRight className="size-4" />
            </Link>
            <Link to="/app/tutor" className="btn border border-white/20 text-white hover:bg-white/10">
              <Bot className="size-4" /> Ask IELTS Up
            </Link>
          </div>
        </div>
        <div className="relative min-w-0">
          <BandGauge band={bands.overall} target={p.targetBand} />
          <p className="text-center text-xs text-white/70 mt-2">
            Target <span className="text-zest font-bold num">{fmtBand(p.targetBand)}</span> · {p.module === 'academic' ? 'Academic' : 'General Training'}
          </p>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {(
          [
            ['Reading', bands.reading],
            ['Listening', bands.listening],
            ['Writing', bands.writing],
            ['Speaking', bands.speaking],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="panel p-4">
            <div className="text-sm text-muted font-semibold">{k}</div>
            <div className="num text-3xl font-bold mt-1">{fmtBand(v)}</div>
            <div className="text-xs text-muted mt-0.5">{v == null ? 'No estimate yet' : 'estimate'}</div>
          </div>
        ))}
      </section>

      <section className="grid md:grid-cols-3 gap-3">
        <div className="panel p-5">
          <div className="flex items-center gap-2 font-bold">
            <Flame className="size-5 text-[#E8590C]" /> Streak
          </div>
          <div className="num text-4xl font-bold mt-2">
            {s} <span className="text-base text-muted font-semibold">day{s === 1 ? '' : 's'}</span>
          </div>
          <div className="flex gap-1.5 mt-3" aria-label="Last 7 days">
            {Array.from({ length: 7 }, (_, i) => {
              const d = new Date()
              d.setDate(d.getDate() - (6 - i))
              const on = progress.days.includes(d.toISOString().slice(0, 10))
              return <span key={i} className={`h-2 flex-1 rounded-full ${on ? 'bg-ultraviolet' : 'bg-line'}`} />
            })}
          </div>
        </div>
        <div className="panel p-5">
          <div className="flex items-center gap-2 font-bold">
            <Timer className="size-5 text-brand" /> Today’s plan
          </div>
          <div className="num text-4xl font-bold mt-2">
            {mins}
            <span className="text-base text-muted font-semibold"> / {p.dailyMinutes} min</span>
          </div>
          <div className="h-2 rounded-full bg-line mt-3 overflow-hidden">
            <div className="h-full bg-ultraviolet rounded-full transition-all" style={{ width: `${goalPct}%` }} />
          </div>
          <p className="text-xs text-muted mt-2">{answeredToday} question{answeredToday === 1 ? '' : 's'} answered today</p>
        </div>
        <div className="panel p-5">
          <div className="flex items-center gap-2 font-bold">
            <CalendarDays className="size-5 text-brand" /> Exam
          </div>
          {daysLeft != null && daysLeft >= 0 ? (
            <>
              <div className="num text-4xl font-bold mt-2">
                {daysLeft} <span className="text-base text-muted font-semibold">days left</span>
              </div>
              <p className="text-xs text-muted mt-2">{new Date(p.examDate!).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </>
          ) : (
            <>
              <p className="text-muted mt-2">No exam date set.</p>
              <Link to="/app/settings" className="text-brand font-semibold text-sm mt-1 inline-block">Add a date</Link>
            </>
          )}
        </div>
      </section>

      <section>
        <h2 className="display text-xl font-bold mb-3">Quick start</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { to: '/app/practice/run', icon: BookOpen, t: 'Continue Reading', d: unanswered != null ? `${unanswered} new questions` : 'Practice by type' },
            { to: '/app/practice/run?filter=incorrect', icon: Flame, t: 'Retry mistakes', d: `${wrong} to review` },
            { to: '/app/writing', icon: PenLine, t: 'Check an essay', d: 'Task 1 or Task 2' },
            { to: '/app/tutor', icon: Bot, t: 'Ask IELTS Up', d: 'Any IELTS question' },
          ].map((x) => (
            <Link key={x.t} to={x.to} className="panel p-4 hover:border-ultraviolet/50 transition group">
              <x.icon className="size-6 text-brand" />
              <div className="font-bold mt-3 group-hover:text-brand">{x.t}</div>
              <div className="text-sm text-muted">{x.d}</div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
