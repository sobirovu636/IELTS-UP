import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Copy, Check, ImagePlus, Mic, MicOff, RotateCcw, Square, X } from 'lucide-react'
import { streamText } from '../../lib/api'
import { Markdown } from '../../lib/md'
import type { ChatMsg, Question } from '../../lib/types'
import { UpMark } from '../components/Gauge'

export interface QContext {
  q: Question
  studentAnswer: string
  submitted: boolean
}

type SR = { start: () => void; stop: () => void; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; lang: string; interimResults: boolean }
const getSR = (): (new () => SR) | null => {
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR }
  return w.SpeechRecognition || w.webkitSpeechRecognition || null
}

async function toImage(file: File): Promise<{ mime: string; data: string }> {
  // Downscale to keep uploads small.
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, 1400 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale)
  c.height = Math.round(bmp.height * scale)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  const url = c.toDataURL('image/jpeg', 0.85)
  return { mime: 'image/jpeg', data: url.split(',')[1] }
}

export default function ChatPanel({
  messages,
  setMessages,
  context,
  suggestions = [],
  compact = false,
}: {
  messages: ChatMsg[]
  setMessages: (m: ChatMsg[]) => void
  context?: QContext
  suggestions?: string[]
  compact?: boolean
}) {
  const [input, setInput] = useState('')
  const [images, setImages] = useState<{ mime: string; data: string }[]>([])
  const [busy, setBusy] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [listening, setListening] = useState(false)
  const [copied, setCopied] = useState<number | null>(null)
  const [error, setError] = useState('')
  const ctrl = useRef<AbortController | null>(null)
  const sr = useRef<SR | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [messages])

  async function send(history: ChatMsg[]) {
    setError('')
    setBusy(true)
    setWaiting(true)
    ctrl.current = new AbortController()
    let reply = ''
    const base = history
    setMessages([...base, { role: 'assistant', content: '' }])
    try {
      await streamText(
        '/api/chat',
        {
          messages: base,
          question: context && {
            passage: context.q.passage,
            instructions: context.q.instructions,
            prompt: context.q.prompt,
            options: context.q.options,
            studentAnswer: context.studentAnswer,
            submitted: context.submitted,
            answer: context.q.answer,
            evidence: context.q.evidence,
          },
        },
        (t) => {
          setWaiting(false)
          reply += t
          setMessages([...base, { role: 'assistant', content: reply }])
        },
        ctrl.current.signal
      )
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
        setError((e as Error).message)
        if (!reply) setMessages(base)
      }
    } finally {
      setBusy(false)
      setWaiting(false)
      ctrl.current = null
    }
  }

  function submit(text = input) {
    if (busy || (!text.trim() && !images.length)) return
    const msg: ChatMsg = { role: 'user', content: text.trim(), ...(images.length ? { images } : {}) }
    setInput('')
    setImages([])
    void send([...messages, msg])
  }

  function again() {
    const lastUser = messages.map((m) => m.role).lastIndexOf('user')
    if (lastUser >= 0) void send(messages.slice(0, lastUser + 1))
  }

  function toggleMic() {
    const C = getSR()
    if (!C) return setError('Voice input is not supported in this browser.')
    if (listening) return sr.current?.stop()
    const r = new C()
    r.lang = 'en-GB'
    r.interimResults = true
    const before = input
    r.onresult = (e) => setInput((before ? before + ' ' : '') + Array.from(e.results).map((x) => x[0].transcript).join(''))
    r.onend = () => setListening(false)
    sr.current = r
    setListening(true)
    r.start()
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className={`flex-1 overflow-y-auto min-h-0 ${compact ? 'p-3' : 'p-4'} grid content-start gap-4`}>
        {!messages.length && (
          <div className="text-center py-6">
            <UpMark size={52} className="mx-auto" />
            <p className="display font-bold text-lg mt-3">Hi, I’m IELTS Up.</p>
            <p className="text-muted text-sm mt-1 max-w-xs mx-auto">{context ? 'I can see this question. Ask me for a hint or why an answer is right.' : 'Ask me anything about IELTS: strategies, grammar, a tricky question, or a photo of your homework.'}</p>
            {!!suggestions.length && (
              <div className="flex flex-wrap justify-center gap-2 mt-4">
                {suggestions.map((s) => (
                  <button key={s} className="chip bg-brand-soft text-brand py-2 px-3 text-sm hover:bg-ultraviolet hover:text-white transition" onClick={() => submit(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {messages.map((m, i) =>
          m.role === 'user' ? (
            <div key={i} className="justify-self-end max-w-[85%] bg-ultraviolet text-white rounded-2xl rounded-br-md px-3.5 py-2.5">
              {m.images?.map((img, j) => <img key={j} src={`data:${img.mime};base64,${img.data}`} alt="Uploaded" className="rounded-lg mb-2 max-h-48" />)}
              <p className="whitespace-pre-wrap">{m.content}</p>
            </div>
          ) : (
            <div key={i} className="flex gap-2.5 max-w-full min-w-0">
              <UpMark size={28} thinking={busy && i === messages.length - 1 && waiting} className="shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                {m.content ? <Markdown text={m.content} /> : <p className="text-muted text-sm pt-1">Thinking…</p>}
                {m.content && !(busy && i === messages.length - 1) && (
                  <div className="flex gap-1 mt-1">
                    <button
                      className="btn-ghost min-h-8 px-2 text-xs"
                      onClick={() => {
                        navigator.clipboard.writeText(m.content)
                        setCopied(i)
                        setTimeout(() => setCopied(null), 1500)
                      }}
                    >
                      {copied === i ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {copied === i ? 'Copied' : 'Copy'}
                    </button>
                    {i === messages.length - 1 && (
                      <button className="btn-ghost min-h-8 px-2 text-xs" onClick={again}>
                        <RotateCcw className="size-3.5" /> Answer again
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )
        )}
        {error && <p className="text-sm text-bad bg-bad-soft rounded-xl px-3 py-2" role="alert">{error}</p>}
        <div ref={end} />
      </div>

      <div className={`border-t border-line bg-surface ${compact ? 'p-2' : 'p-3'}`}>
        {!!images.length && (
          <div className="flex gap-2 mb-2">
            {images.map((img, i) => (
              <div key={i} className="relative">
                <img src={`data:${img.mime};base64,${img.data}`} alt="" className="size-14 rounded-lg object-cover" />
                <button className="absolute -top-1.5 -right-1.5 size-5 rounded-full bg-plum text-white grid place-items-center" onClick={() => setImages(images.filter((_, j) => j !== i))} aria-label="Remove photo">
                  <X className="size-3" />
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="flex items-end gap-1.5">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (f) setImages([...images, await toImage(f)].slice(0, 3))
              e.target.value = ''
            }}
          />
          <button className="btn-ghost min-h-11 px-2.5" onClick={() => fileRef.current?.click()} aria-label="Attach photo">
            <ImagePlus className="size-5" />
          </button>
          <button className={`btn-ghost min-h-11 px-2.5 ${listening ? 'text-bad' : ''}`} onClick={toggleMic} aria-label={listening ? 'Stop voice input' : 'Voice input'}>
            {listening ? <MicOff className="size-5" /> : <Mic className="size-5" />}
          </button>
          <textarea
            rows={1}
            className="input py-2.5 resize-none max-h-32 flex-1"
            placeholder="Ask IELTS Up…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                submit()
              }
            }}
            aria-label="Message"
          />
          {busy ? (
            <button className="btn-primary min-h-11 px-3" onClick={() => ctrl.current?.abort()} aria-label="Stop">
              <Square className="size-4 fill-current" />
            </button>
          ) : (
            <button className="btn-primary min-h-11 px-3" onClick={() => submit()} disabled={!input.trim() && !images.length} aria-label="Send">
              <ArrowUp className="size-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
