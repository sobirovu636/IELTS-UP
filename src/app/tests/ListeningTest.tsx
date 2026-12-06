import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ArrowRight, Check, Clock, Headphones, Pause, Play, RotateCcw, X, FileText } from 'lucide-react'
import { markActive, today, useStore } from '../../lib/store'
import { fmtBand, isCorrect, rawToBand, wordCount } from '../../lib/ielts'
import { setFullBand } from '../../lib/fulltest'
import { speak, stopSpeaking, ttsSupported, useVoicesReady, type Accent } from '../../lib/speech'
import type { Question } from '../../lib/types'
import { choicesFor } from '../components/Question'

interface Speaker { label: string; accent: Accent; pitch: number; rate: number }
interface Part { id: string; title: string; context: string; speakers: Record<string, Speaker>; script: { speaker: string; text: string }[] }
interface LQ extends Omit<Question, 'title' | 'passage'> { passage: string; group: string }
interface Mock { id: string; title: string; minutes: number; parts: Part[]; questions: LQ[] }

type Stage = 'intro' | 'preview' | 'playing' | 'between' | 'review' | 'done'
const PREVIEW = 30
const REVIEW = 120

const asQ = (q: LQ): Question => ({ ...q, title: '', passage: '' })

export default function ListeningTest() {
  const [sp] = useSearchParams()
  const id = sp.get('id') || ''
  const mode = sp.get('mode') === 'practice' ? 'practice' : 'exam'
  const full = sp.get('full') === '1'
  const nav = useNavigate()
  const { update } = useStore()
  useVoicesReady()
  const [mock, setMock] = useState<Mock | null>(null)
  const [stage, setStage] = useState<Stage>('intro')
  const [partIdx, setPartIdx] = useState(0)
  const [line, setLine] = useState(-1)
  const [paused, setPaused] = useState(false)
  const [left, setLeft] = useState(PREVIEW)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [showScript, setShowScript] = useState<Record<string, boolean>>({})
  const [result, setResult] = useState<null | { raw: number; band: number }>(null)
  const playToken = useRef(0)
  const started = useRef(Date.now())

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}mocks/${id}.json`).then((r) => r.json()).then(setMock).catch(() => {})
    return () => {
      playToken.current++
      stopSpeaking()
    }
  }, [id])

  const part = mock?.parts[partIdx]
  const partQs = mock && part ? mock.questions.filter((q) => q.passage === part.id) : []

  // Countdown for preview and final review
  useEffect(() => {
    if (stage !== 'preview' && stage !== 'review') return
    if (left <= 0) {
      if (stage === 'preview') play()
      else submit()
      return
    }
    const t = setTimeout(() => setLeft((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [stage, left]) // eslint-disable-line react-hooks/exhaustive-deps

  function play(from = 0) {
    if (!part) return
    const token = ++playToken.current
    setStage('playing')
    setPaused(false)
    const sayLine = (i: number) => {
      if (token !== playToken.current) return
      if (i >= part.script.length) {
        setLine(-1)
        if (!mock) return
        if (partIdx < mock.parts.length - 1) setStage('between')
        else if (mode === 'exam') {
          setLeft(REVIEW)
          setStage('review')
        } else setStage('review')
        return
      }
      setLine(i)
      const l = part.script[i]
      const v = part.speakers[l.speaker]
      speak(l.text, v.accent, v.rate, () => setTimeout(() => sayLine(i + 1), 350), v.pitch)
    }
    sayLine(from)
  }

  function pause() {
    playToken.current++
    stopSpeaking()
    setPaused(true)
  }

  function nextPart() {
    setPartIdx((i) => i + 1)
    setLeft(PREVIEW)
    setStage('preview')
    window.scrollTo(0, 0)
  }

  function submit() {
    if (!mock) return
    playToken.current++
    stopSpeaking()
    const raw = mock.questions.filter((q) => isCorrect(asQ(q), answers[q.id] || '')).length
    // Scale to a 40-question test for the band estimate.
    const band = rawToBand(Math.round((raw / mock.questions.length) * 40), 'listening')
    setResult({ raw, band })
    if (full) setFullBand('listening', band)
    setStage('done')
    update((p) =>
      markActive({
        ...p,
        attempts: [...p.attempts, { skill: 'listening' as const, band, at: Date.now(), label: mock.id }].slice(-100),
        minutes: { ...p.minutes, [today()]: (p.minutes[today()] || 0) + Math.min(40, (Date.now() - started.current) / 60000) },
      })
    )
    window.scrollTo(0, 0)
  }

  if (!mock || !part) return <div className="p-8 text-muted">Loading test…</div>

  const set = (qid: string, v: string) => setAnswers((a) => ({ ...a, [qid]: v }))
  const showAnswers = stage === 'done' || (mode === 'practice' && stage === 'review')

  function Questions({ qs }: { qs: LQ[] }) {
    let lastInstr = ''
    return (
      <div className="grid gap-4">
        {qs.map((q) => {
          const n = mock!.questions.indexOf(q) + 1
          const choices = choicesFor(asQ(q))
          const instr = q.instructions !== lastInstr ? (lastInstr = q.instructions) : null
          const ok = isCorrect(asQ(q), answers[q.id] || '')
          return (
            <div key={q.id}>
              {instr && <p className="italic text-muted text-sm mb-2">{instr}</p>}
              <div className="flex gap-2">
                <span className="num font-bold text-brand w-6 shrink-0 pt-2">{n}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold mb-1.5">{q.prompt}</p>
                  {choices ? (
                    <div className="grid gap-1.5">
                      {choices.map((c) => {
                        const picked = answers[q.id] === c.value
                        const key = showAnswers && q.answer.includes(c.value)
                        return (
                          <button key={c.value} disabled={showAnswers} onClick={() => set(q.id, picked ? '' : c.value)} aria-pressed={picked}
                            className={`text-left rounded-xl border px-3 py-2 min-h-11 text-[15px] ${key ? 'border-good bg-good-soft' : showAnswers && picked ? 'border-bad bg-bad-soft' : picked ? 'border-ultraviolet bg-ultraviolet text-white' : 'border-line bg-surface hover:border-ultraviolet/60'}`}>
                            {c.label}
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <>
                      <input className={`input max-w-xs ${showAnswers ? (ok ? 'border-good bg-good-soft' : 'border-bad bg-bad-soft') : ''}`} value={answers[q.id] || ''} disabled={showAnswers} onChange={(e) => set(q.id, e.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false} aria-label={`Answer ${n}`} />
                      {q.wordLimit && wordCount(answers[q.id] || '') > q.wordLimit && <p className="text-xs text-bad font-semibold mt-1">Over the word limit</p>}
                    </>
                  )}
                  {showAnswers && (
                    <p className={`text-sm mt-1.5 ${ok ? 'text-good' : 'text-bad'}`}>
                      {ok ? <Check className="inline size-4" /> : <X className="inline size-4" />} {ok ? 'Correct' : `Answer: ${q.answer[0]}`} <span className="text-muted">· {q.explanation}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  function Script({ p }: { p: Part }) {
    const ev = mock!.questions.filter((q) => q.passage === p.id).map((q) => q.evidence)
    return (
      <div className="grid gap-2 text-[15px]">
        {p.script.map((l, i) => {
          const hit = ev.find((e) => l.text.includes(e))
          const j = hit ? l.text.indexOf(hit) : -1
          return (
            <p key={i}>
              <span className="font-bold text-brand">{p.speakers[l.speaker].label}: </span>
              {j < 0 ? l.text : (<>{l.text.slice(0, j)}<mark className="evidence">{hit}</mark>{l.text.slice(j + hit!.length)}</>)}
            </p>
          )
        })}
      </div>
    )
  }

  // ---------- Results ----------
  if (stage === 'done' && result)
    return (
      <div className="min-h-dvh bg-bg">
        <div className="scope-dark bg-plum">
          <div className="mx-auto max-w-3xl px-5 py-8 sm:py-12">
            <Link to="/app/tests" className="text-white/75 text-sm hover:text-white">← Back to tests</Link>
            <h1 className="display text-white text-3xl font-extrabold mt-3">{mock.title}</h1>
            <div className="grid grid-cols-2 gap-3 mt-6 max-w-md">
              <div className="rounded-2xl bg-white/10 p-4">
                <div className="text-white/70 text-sm">Score</div>
                <div className="num text-white text-4xl font-bold">{result.raw}<span className="text-xl text-white/60">/{mock.questions.length}</span></div>
              </div>
              <div className="rounded-2xl bg-zest p-4">
                <div className="text-plum/80 text-sm font-semibold">Band estimate</div>
                <div className="num text-plum text-4xl font-bold">{fmtBand(result.band)}</div>
              </div>
            </div>
            {mock.questions.length !== 40 && <p className="text-white/70 text-sm mt-4">Scaled from {mock.questions.length} questions to the 40-question band table. A rough estimate.</p>}
          </div>
        </div>
        <div className="mx-auto max-w-3xl px-4 sm:px-5 py-6 grid gap-6">
          {mock.parts.map((p) => (
            <section key={p.id} className="panel p-4 sm:p-5">
              <h2 className="display font-bold text-lg mb-3">{p.title}</h2>
              <Questions qs={mock.questions.filter((q) => q.passage === p.id)} />
              <button className="btn-ghost mt-4 text-sm" onClick={() => setShowScript((s) => ({ ...s, [p.id]: !s[p.id] }))}>
                <FileText className="size-4" /> {showScript[p.id] ? 'Hide' : 'Show'} transcript
              </button>
              {showScript[p.id] && <div className="mt-3 panel p-4 bg-surface-2"><Script p={p} /></div>}
            </section>
          ))}
          <div className="flex gap-2">
            {full ? (
              <Link to="/app/tests/full" className="btn-primary">Continue the full test <ArrowRight className="size-4" /></Link>
            ) : (
              <button className="btn-primary" onClick={() => nav(0)}><RotateCcw className="size-4" /> Try again</button>
            )}
            <Link to="/app" className="btn-line">Dashboard</Link>
          </div>
        </div>
      </div>
    )

  // ---------- Test ----------
  return (
    <div className="min-h-dvh flex flex-col bg-bg">
      <header className="sticky top-0 z-20 flex items-center gap-2 px-3 sm:px-4 h-14 border-b border-line bg-surface">
        <button className="btn-ghost min-h-10 px-2.5" onClick={() => { playToken.current++; stopSpeaking(); nav(full ? '/app/tests/full' : '/app/tests') }} aria-label="Leave test"><X className="size-5" /></button>
        <div className="min-w-0">
          <div className="font-bold text-sm truncate">{mock.title}</div>
          <div className="text-xs text-muted">{mode === 'exam' ? 'Exam mode · audio plays once' : 'Practice mode'}</div>
        </div>
        {(stage === 'preview' || (stage === 'review' && mode === 'exam')) && (
          <div className={`ml-auto num font-bold flex items-center gap-1.5 px-3 py-1.5 rounded-xl ${left <= 10 ? 'bg-bad-soft text-bad' : 'bg-surface-2'}`} role="timer">
            <Clock className="size-4" /> {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
          </div>
        )}
        {stage === 'review' && <button className={`btn-primary min-h-10 ${mode === 'exam' ? '' : 'ml-auto'}`} onClick={submit}>Submit</button>}
      </header>

      <div className="mx-auto w-full max-w-3xl px-4 sm:px-5 py-5 grid gap-4">
        {stage === 'intro' ? (
          <div className="panel p-6 text-center">
            <Headphones className="size-10 text-brand mx-auto" />
            <h1 className="display text-2xl font-extrabold mt-3">Put your headphones on</h1>
            <p className="text-muted mt-2 max-w-md mx-auto">
              There are {mock.parts.length} parts. Before each part you get {PREVIEW} seconds to read the questions. {mode === 'exam' ? 'The audio plays once only, like the real test.' : 'In practice mode you can pause and replay.'} Answer while you listen.
            </p>
            {!ttsSupported() && <p className="text-bad text-sm mt-3">Your browser can’t play the audio. Try Chrome, Edge or Safari.</p>}
            <button className="btn-primary mt-5" onClick={() => { setLeft(PREVIEW); setStage('preview') }} disabled={!ttsSupported()}>
              <Play className="size-4" /> Start Part 1
            </button>
          </div>
        ) : (
          <>
            <div className="scope-dark bg-plum rounded-3xl p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="chip bg-white/10 text-zest">{stage === 'review' ? 'Check your answers' : part.title}</span>
                {stage === 'playing' && (
                  <span className="flex items-center gap-1.5 text-white/80 text-sm">
                    <span className="flex gap-0.5 items-end h-4" aria-hidden>
                      {[0, 1, 2, 3].map((b) => <span key={b} className={`w-1 bg-zest rounded-full ${paused ? 'h-1' : 'animate-pulse'}`} style={{ height: paused ? 4 : 6 + ((b * 5 + line) % 10), animationDelay: `${b * 120}ms` }} />)}
                    </span>
                    {paused ? 'Paused' : 'Playing'}
                  </span>
                )}
              </div>
              <p className="text-white mt-3">{stage === 'review' ? (mode === 'exam' ? `You have ${REVIEW / 60} minutes to check your answers before they are submitted.` : 'Here are the answers. Open the transcript to see where each one was said.') : part.context}</p>
              {stage === 'playing' && (
                <div className="mt-4">
                  <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div className="h-full bg-zest transition-all" style={{ width: `${((line + 1) / part.script.length) * 100}%` }} />
                  </div>
                  {mode === 'practice' && (
                    <div className="flex gap-2 mt-3">
                      {paused ? (
                        <button className="btn-zest min-h-10" onClick={() => play(Math.max(0, line))}><Play className="size-4" /> Resume</button>
                      ) : (
                        <button className="btn min-h-10 text-white border border-white/25 hover:bg-white/10" onClick={pause}><Pause className="size-4" /> Pause</button>
                      )}
                      <button className="btn min-h-10 text-white border border-white/25 hover:bg-white/10" onClick={() => play(0)}><RotateCcw className="size-4" /> Restart part</button>
                    </div>
                  )}
                </div>
              )}
              {stage === 'preview' && (
                <button className="btn-zest mt-4 min-h-10" onClick={() => play()}><Play className="size-4" /> Start the audio now</button>
              )}
              {stage === 'between' && (
                <button className="btn-zest mt-4 min-h-10" onClick={nextPart}>Go to Part {partIdx + 2}</button>
              )}
            </div>

            {stage === 'review' ? (
              mock.parts.map((p) => (
                <section key={p.id} className="panel p-4 sm:p-5">
                  <h2 className="font-bold mb-3">{p.title}</h2>
                  <Questions qs={mock.questions.filter((q) => q.passage === p.id)} />
                  {mode === 'practice' && (
                    <>
                      <button className="btn-ghost mt-4 text-sm" onClick={() => setShowScript((s) => ({ ...s, [p.id]: !s[p.id] }))}><FileText className="size-4" /> {showScript[p.id] ? 'Hide' : 'Show'} transcript</button>
                      {showScript[p.id] && <div className="mt-3 panel p-4 bg-surface-2"><Script p={p} /></div>}
                    </>
                  )}
                </section>
              ))
            ) : (
              <section className="panel p-4 sm:p-5">
                <Questions qs={partQs} />
              </section>
            )}
          </>
        )}
      </div>
    </div>
  )
}
