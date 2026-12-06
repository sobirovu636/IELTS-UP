import { useEffect, useRef, useState } from 'react'
import { Mic, Square, Volume2, Play, RotateCcw, Send, Shuffle, ChevronRight, Info } from 'lucide-react'
import { streamText } from '../../lib/api'
import { Markdown } from '../../lib/md'
import { markActive, today, useStore } from '../../lib/store'
import { compareWords, recognitionSupported, speak, stopSpeaking, ttsSupported, useSpeechCapture, useVoicesReady, type Accent } from '../../lib/speech'
import { UpMark } from '../components/Gauge'
import { PageHeader } from '../AppShell'

interface Clip { id: string; title: string; level: string; topic: string; lines: string[] }
interface Bank {
  part1: { topic: string; questions: string[] }[]
  part2: { cue: string; points: string[]; part3: string[] }[]
}

const base = import.meta.env.BASE_URL
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]

// ---------------- Shadowing ----------------
function ShadowLine({ line, n, accent, rate }: { line: string; n: number; accent: Accent; rate: number }) {
  const cap = useSpeechCapture(accent)
  const [playing, setPlaying] = useState(false)
  const said = cap.transcript || cap.interim
  const cmp = said && !cap.recording ? compareWords(line, said) : null
  return (
    <li className="panel p-4">
      <div className="flex items-start gap-3">
        <span className="num font-bold text-brand w-5 shrink-0 pt-0.5">{n}</span>
        <p className="flex-1 text-[17px] leading-relaxed">
          {cmp ? cmp.words.map((w, i) => <span key={i} className={w.ok ? '' : 'text-bad underline decoration-dotted'}>{w.w} </span>) : line}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 mt-3 pl-8">
        <button className="btn-ghost min-h-10 text-sm" onClick={() => { setPlaying(true); speak(line, accent, rate, () => setPlaying(false)) }} disabled={!ttsSupported()}>
          <Volume2 className={`size-4 ${playing ? 'text-brand' : ''}`} /> Listen
        </button>
        {cap.recording ? (
          <button className="btn min-h-10 text-sm bg-bad text-white" onClick={cap.stop}>
            <Square className="size-4 fill-current" /> Stop · {cap.seconds}s
          </button>
        ) : (
          <button className="btn-primary min-h-10 text-sm" onClick={() => { stopSpeaking(); void cap.start() }}>
            <Mic className="size-4" /> {cap.audioUrl ? 'Record again' : 'Record'}
          </button>
        )}
        {cap.audioUrl && !cap.recording && (
          <button className="btn-line min-h-10 text-sm" onClick={() => new Audio(cap.audioUrl!).play()}>
            <Play className="size-4" /> My voice
          </button>
        )}
        {cmp && (
          <span className={`chip ${cmp.score >= 85 ? 'bg-good-soft text-good' : cmp.score >= 60 ? 'bg-zest text-plum' : 'bg-bad-soft text-bad'}`}>
            {cmp.score}% words matched
          </span>
        )}
      </div>
      {cap.recording && said && <p className="text-sm text-muted mt-2 pl-8 italic">“{said}”</p>}
      {cap.error && <p className="text-sm text-bad mt-2 pl-8">{cap.error}</p>}
    </li>
  )
}

function Shadowing() {
  const [clips, setClips] = useState<Clip[]>([])
  const [sel, setSel] = useState(0)
  const [accent, setAccent] = useState<Accent>('en-GB')
  const [rate, setRate] = useState(0.95)
  const [playingAll, setPlayingAll] = useState(false)
  useVoicesReady()
  useEffect(() => {
    fetch(`${base}shadowing/clips.json`).then((r) => r.json()).then(setClips).catch(() => {})
    return () => void stopSpeaking()
  }, [])
  const clip = clips[sel]

  function playAll() {
    if (!clip) return
    setPlayingAll(true)
    let i = 0
    const next = () => (i < clip.lines.length ? speak(clip.lines[i++], accent, rate, next) : setPlayingAll(false))
    next()
  }

  return (
    <div className="grid lg:grid-cols-[260px_minmax(0,1fr)] gap-4">
      <div className="grid gap-2 content-start">
        <div className="panel p-3 grid gap-3">
          <div className="flex gap-1.5" role="group" aria-label="Accent">
            {(['en-GB', 'en-US'] as const).map((a) => (
              <button key={a} aria-pressed={accent === a} onClick={() => setAccent(a)} className={`chip flex-1 justify-center py-2 text-sm ${accent === a ? 'bg-ultraviolet text-white' : 'bg-surface-2 text-ink'}`}>
                {a === 'en-GB' ? '🇬🇧 UK' : '🇺🇸 US'}
              </button>
            ))}
          </div>
          <label className="text-sm">
            <span className="font-semibold">Speed</span> <span className="text-muted num">{rate.toFixed(2)}×</span>
            <input type="range" min={0.6} max={1.2} step={0.05} value={rate} onChange={(e) => setRate(+e.target.value)} className="w-full accent-[#5B3DF5]" />
          </label>
        </div>
        <div className="flex lg:grid gap-2 overflow-x-auto no-scrollbar pb-1">
          {clips.map((c, i) => (
            <button key={c.id} onClick={() => { stopSpeaking(); setSel(i) }} className={`panel p-3 text-left shrink-0 w-56 lg:w-auto transition ${sel === i ? 'border-ultraviolet ring-2 ring-ultraviolet/25' : 'hover:border-ultraviolet/50'}`}>
              <div className="font-bold">{c.title}</div>
              <div className="text-xs text-muted mt-0.5">{c.topic} · {c.level}</div>
            </button>
          ))}
        </div>
      </div>
      {clip && (
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="display font-bold text-xl">{clip.title}</h2>
              <p className="text-sm text-muted">Listen to a line, then record yourself saying it the same way.</p>
            </div>
            <button className="btn-line" onClick={() => (playingAll ? (stopSpeaking(), setPlayingAll(false)) : playAll())}>
              {playingAll ? <Square className="size-4" /> : <Volume2 className="size-4" />} {playingAll ? 'Stop' : 'Play all'}
            </button>
          </div>
          <ol className="grid gap-2" key={clip.id + accent}>
            {clip.lines.map((l, i) => <ShadowLine key={i} line={l} n={i + 1} accent={accent} rate={rate} />)}
          </ol>
          {!recognitionSupported() && (
            <p className="text-xs text-muted mt-3 flex gap-1.5"><Info className="size-4 shrink-0" /> Word matching needs Chrome or Edge. Recording and playback still work here.</p>
          )}
        </div>
      )}
    </div>
  )
}

// ---------------- Speaking test ----------------
type Stage = 'choose' | 'prep' | 'answer' | 'review'

function SpeakingTest() {
  const { update } = useStore()
  const [bank, setBank] = useState<Bank | null>(null)
  const [part, setPart] = useState<1 | 2 | 3>(1)
  const [question, setQuestion] = useState('')
  const [points, setPoints] = useState<string[]>([])
  const [stage, setStage] = useState<Stage>('choose')
  const [prepLeft, setPrepLeft] = useState(60)
  const [feedback, setFeedback] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const cap = useSpeechCapture('en-GB')
  const ctrl = useRef<AbortController | null>(null)
  const limit = part === 2 ? 120 : part === 1 ? 45 : 75

  useEffect(() => {
    fetch(`${base}speaking/questions.json`).then((r) => r.json()).then(setBank).catch(() => {})
    return () => void stopSpeaking()
  }, [])

  // Part 2 preparation countdown
  useEffect(() => {
    if (stage !== 'prep') return
    if (prepLeft <= 0) return void begin()
    const t = setTimeout(() => setPrepLeft((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [stage, prepLeft]) // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-stop at the time limit
  useEffect(() => {
    if (cap.recording && cap.seconds >= limit) finish()
  }, [cap.seconds]) // eslint-disable-line react-hooks/exhaustive-deps

  function choose(p: 1 | 2 | 3) {
    if (!bank) return
    setPart(p)
    setFeedback('')
    setError('')
    if (p === 1) {
      const t = pick(bank.part1)
      setQuestion(pick(t.questions))
      setPoints([])
      setStage('answer')
    } else {
      const c = pick(bank.part2)
      setQuestion(p === 2 ? c.cue : pick(c.part3))
      setPoints(p === 2 ? c.points : [])
      setPrepLeft(60)
      setStage(p === 2 ? 'prep' : 'answer')
    }
  }

  function begin() {
    setStage('answer')
    void cap.start()
  }

  function finish() {
    cap.stop()
    setStage('review')
  }

  async function getFeedback() {
    setBusy(true)
    setError('')
    setFeedback('')
    ctrl.current = new AbortController()
    let out = ''
    try {
      await streamText('/api/speaking', { part, question, transcript: cap.transcript, seconds: cap.seconds }, (t) => {
        out += t
        setFeedback(out)
      }, ctrl.current.signal)
      const m = /Band estimate:\s*\**\s*(\d(?:\.\d)?)/i.exec(out)
      if (m) {
        const band = Math.min(9, Math.max(0, parseFloat(m[1])))
        update((p) =>
          markActive({
            ...p,
            attempts: [...p.attempts, { skill: 'speaking' as const, band, at: Date.now(), label: `Part ${part}` }].slice(-100),
            minutes: { ...p.minutes, [today()]: (p.minutes[today()] || 0) + cap.seconds / 60 + 1 },
          })
        )
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (stage === 'choose')
    return (
      <div className="grid sm:grid-cols-3 gap-3">
        {([
          [1, 'Part 1', 'Short questions about you. Answer in 20–45 seconds.'],
          [2, 'Part 2', 'A cue card: 1 minute to prepare, then speak for up to 2 minutes.'],
          [3, 'Part 3', 'A deeper discussion question. Give reasons and examples.'],
        ] as const).map(([p, t, d]) => (
          <button key={p} onClick={() => choose(p)} className="panel p-5 text-left hover:border-ultraviolet/50 transition" disabled={!bank}>
            <div className="num text-3xl font-bold text-brand">{p}</div>
            <div className="display font-bold text-lg mt-1">{t}</div>
            <p className="text-sm text-muted mt-1">{d}</p>
            <p className="text-brand text-sm font-semibold mt-3 flex items-center gap-1">Start <ChevronRight className="size-4" /></p>
          </button>
        ))}
        {!recognitionSupported() && (
          <p className="sm:col-span-3 text-sm text-muted flex gap-2"><Info className="size-4 shrink-0 mt-0.5" /> Automatic transcripts need Chrome or Edge. In other browsers you can type what you said before getting feedback.</p>
        )}
      </div>
    )

  return (
    <div className="grid lg:grid-cols-2 gap-4 items-start">
      <div className="grid gap-3 min-w-0">
        <div className="scope-dark bg-plum rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="chip bg-white/10 text-zest">Part {part}</span>
            <div className="flex gap-1">
              <button className="btn min-h-9 px-2.5 text-white/85 hover:bg-white/10" onClick={() => speak(question, 'en-GB', 0.95)} aria-label="Hear the question"><Volume2 className="size-4" /></button>
              {stage !== 'answer' && <button className="btn min-h-9 px-2.5 text-white/85 hover:bg-white/10" onClick={() => choose(part)} aria-label="Another question"><Shuffle className="size-4" /></button>}
            </div>
          </div>
          <p className="display text-white text-2xl font-bold mt-3 leading-snug">{question}</p>
          {!!points.length && (
            <div className="mt-3 text-white/85">
              <p className="text-sm text-white/70">You should say:</p>
              <ul className="list-disc pl-5 mt-1 grid gap-0.5">{points.map((p) => <li key={p}>{p}</li>)}</ul>
            </div>
          )}
        </div>

        {stage === 'prep' && (
          <div className="panel p-5 text-center">
            <div className="text-sm text-muted">Preparation time</div>
            <div className="num text-5xl font-bold mt-1">{Math.floor(prepLeft / 60)}:{String(prepLeft % 60).padStart(2, "0")}</div>
            <p className="text-sm text-muted mt-1">Make notes on paper. Recording starts automatically.</p>
            <button className="btn-primary mt-4" onClick={begin}><Mic className="size-4" /> I’m ready, start now</button>
          </div>
        )}

        {stage === 'answer' && (
          <div className="panel p-5 text-center">
            {cap.recording ? (
              <>
                <div className="relative mx-auto size-20 grid place-items-center">
                  <span className="absolute inset-0 rounded-full bg-bad/20 animate-ping" />
                  <span className="relative size-16 rounded-full bg-bad grid place-items-center"><Mic className="size-7 text-white" /></span>
                </div>
                <div className="num text-3xl font-bold mt-3">{Math.floor(cap.seconds / 60)}:{String(cap.seconds % 60).padStart(2, '0')} <span className="text-base text-muted">/ {Math.floor(limit / 60)}:{String(limit % 60).padStart(2, '0')}</span></div>
                <button className="btn-primary mt-4" onClick={finish}><Square className="size-4 fill-current" /> I’ve finished</button>
              </>
            ) : (
              <>
                <p className="text-muted">Press record and answer out loud, as if the examiner is in front of you.</p>
                <button className="btn-primary mt-4" onClick={() => { stopSpeaking(); void cap.start() }}><Mic className="size-4" /> Record my answer</button>
              </>
            )}
            {(cap.transcript || cap.interim) && <p className="text-sm text-muted mt-4 text-left italic">“{cap.transcript} {cap.interim}”</p>}
            {cap.error && <p className="text-sm text-bad mt-3">{cap.error}</p>}
          </div>
        )}

        {stage === 'review' && (
          <div className="panel p-4 grid gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold">Your answer</span>
              <span className="text-sm text-muted num">{cap.seconds}s · {cap.transcript.split(/\s+/).filter(Boolean).length} words</span>
            </div>
            {cap.audioUrl && <audio controls src={cap.audioUrl} className="w-full" />}
            <label className="text-sm text-muted" htmlFor="tr">Transcript {recognitionSupported() ? '(fix any mistakes the computer made)' : '(type what you said)'}</label>
            <textarea id="tr" className="input min-h-32 py-2.5" value={cap.transcript} onChange={(e) => cap.setTranscript(e.target.value)} />
            <div className="flex flex-wrap gap-2">
              <button className="btn-primary" onClick={getFeedback} disabled={busy || cap.transcript.trim().split(/\s+/).length < 8}><Send className="size-4" /> Get feedback</button>
              <button className="btn-line" onClick={() => { setFeedback(''); setStage(part === 2 ? 'prep' : 'answer'); setPrepLeft(60) }}><RotateCcw className="size-4" /> Try again</button>
              <button className="btn-ghost" onClick={() => setStage('choose')}>Choose another part</button>
            </div>
          </div>
        )}
      </div>

      <div className="panel p-5 min-w-0 lg:sticky lg:top-6">
        {!feedback && !busy && !error && (
          <div className="text-center py-8 text-muted">
            <UpMark size={44} className="mx-auto" />
            <p className="mt-3">After you answer, IELTS Up estimates your band for fluency, vocabulary and grammar, and shows a band-8 model answer.</p>
          </div>
        )}
        {busy && !feedback && <div className="flex items-center gap-3 text-muted"><UpMark size={32} thinking /> Listening back to your answer…</div>}
        {feedback && <Markdown text={feedback} />}
        {error && <p className="text-bad bg-bad-soft rounded-xl px-3 py-2 text-sm" role="alert">{error}</p>}
        <p className="text-xs text-muted mt-4">Bands are estimates from a transcript. Pronunciation is not scored.</p>
      </div>
    </div>
  )
}

export default function Speaking() {
  const [tab, setTab] = useState<'test' | 'shadow'>('test')
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-5 sm:py-8">
      <PageHeader title="Speaking Lab" sub="Answer real-style questions out loud, or shadow native speakers line by line." />
      <div className="flex gap-1.5 mb-5" role="tablist">
        {([['test', 'Speaking practice'], ['shadow', 'Shadowing']] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => { stopSpeaking(); setTab(k) }} className={`chip py-2 px-4 text-sm ${tab === k ? 'bg-ultraviolet text-white' : 'bg-surface-2 text-ink hover:bg-brand-soft'}`}>{l}</button>
        ))}
      </div>
      {tab === 'test' ? <SpeakingTest /> : <Shadowing />}
    </div>
  )
}
