import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { motion } from 'framer-motion'
import { ArrowRight, BookOpenCheck, Bot, ChevronDown, Headphones, Mic, PenLine, Timer, Smartphone, Quote } from 'lucide-react'
import { Dial, Logo } from '../app/components/Gauge'
import { Feedback, Passage, QuestionBody } from '../app/components/Question'
import { loadBank } from '../lib/bank'
import { useAuth } from '../lib/auth'
import type { Question } from '../lib/types'
import { BRAND } from '../../shared/brand.js'

export function Footer() {
  return (
    <footer className="border-t border-line text-sm text-muted">
      <div className="mx-auto max-w-6xl px-5 py-8 grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Logo />
          <span>© {new Date().getFullYear()} {BRAND.name} · Tashkent</span>
        </div>
        <p className="text-xs leading-relaxed">
          IELTS is a registered trademark of the British Council, IDP IELTS and Cambridge University Press &amp; Assessment. This site is
          not affiliated with, approved or endorsed by them. All bands shown are estimates.
        </p>
      </div>
    </footer>
  )
}

function TryQuestion() {
  const [q, setQ] = useState<Question | null>(null)
  const [value, setValue] = useState('')
  const [submitted, setSubmitted] = useState(false)
  useEffect(() => {
    loadBank().then((b) => setQ(b.find((x) => x.id === 'r003') || b[0]))
  }, [])
  if (!q) return <div className="panel h-72 animate-pulse" />
  return (
    <div className="panel p-5 sm:p-7 grid md:grid-cols-2 gap-6 shadow-[0_20px_60px_-30px_rgba(91,61,245,.45)]">
      <div className="min-w-0">
        <Passage q={q} showEvidence={submitted} />
      </div>
      <div className="min-w-0 grid gap-4 content-start">
        <QuestionBody q={q} value={value} onChange={setValue} submitted={submitted} />
        {!submitted ? (
          <button className="btn-primary" disabled={!value} onClick={() => setSubmitted(true)}>
            Check answer
          </button>
        ) : (
          <>
            <Feedback q={q} value={value} />
            <Link to="/signup" className="btn-zest">
              Get 200+ questions like this <ArrowRight className="size-4" />
            </Link>
          </>
        )}
      </div>
    </div>
  )
}

const FEATURES = [
  { icon: BookOpenCheck, title: 'Reading by question type', text: 'TFNG, matching headings, gap-fills and more. Every answer comes with the exact sentence that proves it.' },
  { icon: Bot, title: 'An AI tutor on every question', text: `Stuck? Ask ${BRAND.tutor}. It sees the question you are on and explains it in English, Uzbek or Russian.` },
  { icon: PenLine, title: 'Essay checker', text: 'Band estimates for all four Writing criteria, your top fixes, and one paragraph rewritten at band 8.' },
  { icon: Timer, title: 'Full mock tests', text: 'Timed, split-screen, flags and a bottom navigator: just like the computer-delivered test.', soon: true },
  { icon: Headphones, title: 'Listening practice', text: 'Play-once recordings with real exam timing and review.', soon: true },
  { icon: Mic, title: 'Speaking Lab', text: 'Shadow native speakers line by line, record yourself and compare.', soon: true },
]

const FAQ = [
  ['Is it free?', 'Yes. Practice, the tutor and the essay checker are free while we are in early access.'],
  ['Are the bands official?', 'No. Every band on IELTS Up is an estimate based on public band tables and the official writing criteria. Only the real test gives an official score.'],
  ['Academic or General Training?', 'Both. Pick your module when you sign up and change it any time in Settings.'],
  ['Does it work on my phone?', 'It was designed on a phone first. Everything works on a 390 px screen, with big tap targets and no sideways scrolling.'],
  ['Where do the questions come from?', 'All passages and questions are written for IELTS Up. Every answer is checked by a script that makes sure its evidence appears word for word in the passage.'],
]

export default function Landing() {
  const { user } = useAuth()
  const [open, setOpen] = useState<number | null>(0)
  return (
    <div className="min-h-dvh bg-bg">
      {/* Hero: always dark */}
      <section className="scope-dark bg-plum relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" aria-hidden>
          <div className="absolute -top-40 -right-32 size-[520px] rounded-full bg-ultraviolet/40 blur-[120px]" />
          <div className="absolute -bottom-48 -left-24 size-[380px] rounded-full bg-zest/10 blur-[110px]" />
        </div>
        <header className="relative mx-auto max-w-6xl px-5 h-16 flex items-center justify-between">
          <Logo dark />
          <nav className="flex items-center gap-2">
            {user ? (
              <Link to="/app" className="btn-zest min-h-10">Open app</Link>
            ) : (
              <>
                <Link to="/signin" className="btn min-h-10 text-white/90 hover:text-white">Sign in</Link>
                <Link to="/signup" className="btn-zest min-h-10">Start free</Link>
              </>
            )}
          </nav>
        </header>
        <div className="relative mx-auto max-w-6xl px-5 pt-8 pb-16 md:pt-16 md:pb-24 grid md:grid-cols-[1.1fr_1fr] gap-10 items-center">
          <div className="min-w-0">
            <motion.span initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="chip bg-white/10 text-zest mb-5">
              ● Early access · Academic &amp; General
            </motion.span>
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="display text-white text-[40px] leading-[1.05] sm:text-6xl font-extrabold"
            >
              Push your band <span className="text-zest">up.</span>
              <br />
              One question at a time.
            </motion.h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="mt-5 text-lg text-white/80 max-w-xl">
              IELTS practice that shows you <em>exactly</em> why each answer is right, an AI tutor that knows the question you are on, and honest band
              estimates for every skill.
            </motion.p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={user ? '/app' : '/signup'} className="btn-zest text-base px-6 min-h-12">
                Start practising free <ArrowRight className="size-4" />
              </Link>
              <a href="#try" className="btn min-h-12 px-5 text-white border border-white/20 hover:bg-white/10">
                Try a question
              </a>
            </div>
            <p className="mt-6 flex items-center gap-2 text-sm text-white/60">
              <Smartphone className="size-4" /> Built for your phone first.
            </p>
          </div>
          <div className="min-w-0">
            <Dial />
          </div>
        </div>
      </section>

      <section id="try" className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="display text-3xl sm:text-4xl font-extrabold">Try one now</h2>
        <p className="text-muted mt-2 mb-6">A real IELTS Up question. Answer it, then see the evidence light up in the passage.</p>
        <TryQuestion />
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12">
        <h2 className="display text-3xl sm:text-4xl font-extrabold mb-8">Everything you need to go up a band</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="panel p-5 relative">
              {f.soon && <span className="chip bg-zest text-plum absolute top-4 right-4">Opening soon</span>}
              <div className="size-11 rounded-xl bg-brand-soft text-brand grid place-items-center mb-4">
                <f.icon className="size-5" />
              </div>
              <h3 className="display font-bold text-lg">{f.title}</h3>
              <p className="text-muted mt-1.5 leading-relaxed">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12">
        <h2 className="display text-3xl sm:text-4xl font-extrabold mb-8">How it works</h2>
        <ol className="grid md:grid-cols-3 gap-4">
          {[
            ['Tell us your goal', 'Module, current level, target band and exam date. It takes 30 seconds.'],
            ['Practise a little every day', 'Short questions that fit a bus ride. Every mistake is saved so you can retry it.'],
            ['Watch the needle move', 'Your band estimate updates as you practise, with your target marked in lime.'],
          ].map(([t, d], i) => (
            <li key={t} className="panel p-5">
              <div className="num text-4xl font-bold text-brand">0{i + 1}</div>
              <h3 className="display font-bold text-lg mt-2">{t}</h3>
              <p className="text-muted mt-1.5">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12">
        <div className="scope-dark bg-plum rounded-3xl p-7 sm:p-10 grid md:grid-cols-[auto_1fr] gap-6 items-center">
          <Quote className="size-10 text-zest" />
          <p className="display text-white text-2xl sm:text-3xl font-bold leading-snug">
            “Every answer is provable. If we can’t point to the sentence that proves it, it doesn’t go in the bank.”
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-12">
        <h2 className="display text-3xl sm:text-4xl font-extrabold mb-6">Questions</h2>
        <div className="grid gap-2">
          {FAQ.map(([q, a], i) => (
            <div key={q} className="panel">
              <button className="w-full flex items-center justify-between gap-3 p-4 text-left font-semibold min-h-12" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
                {q}
                <ChevronDown className={`size-5 shrink-0 transition ${open === i ? 'rotate-180' : ''}`} />
              </button>
              {open === i && <p className="px-4 pb-4 text-muted leading-relaxed">{a}</p>}
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-16">
        <div className="rounded-3xl bg-ultraviolet p-8 sm:p-12 text-center">
          <h2 className="display text-white text-3xl sm:text-4xl font-extrabold">Ready to go up?</h2>
          <p className="text-white/85 mt-2">Free while in early access. No card needed.</p>
          <Link to={user ? '/app' : '/signup'} className="btn-zest mt-6 text-base px-6 min-h-12">
            Create my account <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>
      <Footer />
    </div>
  )
}
