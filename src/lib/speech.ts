// Browser speech helpers: text-to-speech, recording, and speech recognition.
import { useCallback, useEffect, useRef, useState } from 'react'

export type Accent = 'en-GB' | 'en-US' | 'en-AU'

function pickVoice(accent: Accent): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis?.getVoices() || []
  const exact = voices.filter((v) => v.lang.replace('_', '-') === accent)
  return (
    exact.find((v) => /natural|neural|google|samantha|daniel|serena|aria|libby|sonia|jenny|guy/i.test(v.name)) ||
    exact[0] ||
    voices.find((v) => v.lang.replace('_', '-') === 'en-GB') ||
    voices.find((v) => v.lang.startsWith('en'))
  )
}

export const ttsSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window

// Keep a reference so Chrome doesn't garbage-collect the utterance (which drops onend).
let current: SpeechSynthesisUtterance | null = null
let watchdog: ReturnType<typeof setTimeout> | undefined

export function speak(text: string, accent: Accent, rate = 1, onEnd?: () => void, pitch = 1) {
  if (!ttsSupported()) return onEnd?.()
  window.speechSynthesis.cancel()
  clearTimeout(watchdog)
  const u = new SpeechSynthesisUtterance(text)
  u.lang = accent
  u.rate = rate
  u.pitch = pitch
  const v = pickVoice(accent)
  if (v) u.voice = v
  let done = false
  const finish = () => {
    if (done || current !== u) return
    done = true
    clearTimeout(watchdog)
    onEnd?.()
  }
  u.onend = finish
  u.onerror = finish
  current = u
  window.speechSynthesis.speak(u)
  // Fallback if the browser never fires onend: ~2.5 words/sec, generous margin.
  const words = text.split(/\s+/).length
  watchdog = setTimeout(finish, ((words / 2.5) / rate) * 1000 * 1.8 + 4000)
}

export const stopSpeaking = () => {
  current = null
  clearTimeout(watchdog)
  if (ttsSupported()) window.speechSynthesis.cancel()
}

// Voices load asynchronously in Chrome.
export function useVoicesReady() {
  const [ready, setReady] = useState(() => ttsSupported() && speechSynthesis.getVoices().length > 0)
  useEffect(() => {
    if (!ttsSupported()) return
    const on = () => setReady(true)
    speechSynthesis.addEventListener('voiceschanged', on)
    return () => speechSynthesis.removeEventListener('voiceschanged', on)
  }, [])
  return ready
}

type Rec = {
  start: () => void
  stop: () => void
  abort: () => void
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: (e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void
  onend: () => void
  onerror: (e: { error: string }) => void
}
const RecCtor = (): (new () => Rec) | null => {
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec }
  return w.SpeechRecognition || w.webkitSpeechRecognition || null
}
export const recognitionSupported = () => typeof window !== 'undefined' && !!RecCtor()

/** Records audio and (where supported) transcribes it live. */
export function useSpeechCapture(lang: Accent = 'en-GB') {
  const [recording, setRecording] = useState(false)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [transcript, setTranscript] = useState('')
  const [interim, setInterim] = useState('')
  const [error, setError] = useState('')
  const [seconds, setSeconds] = useState(0)
  const media = useRef<MediaRecorder | null>(null)
  const rec = useRef<Rec | null>(null)
  const chunks = useRef<Blob[]>([])
  const started = useRef(0)
  const timer = useRef<number | undefined>(undefined)
  const finalText = useRef('')
  const wantRec = useRef(false)

  const start = useCallback(async () => {
    setError('')
    setTranscript('')
    setInterim('')
    finalText.current = ''
    if (audioUrl) URL.revokeObjectURL(audioUrl)
    setAudioUrl(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr = new MediaRecorder(stream)
      chunks.current = []
      mr.ondataavailable = (e) => e.data.size && chunks.current.push(e.data)
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        setAudioUrl(URL.createObjectURL(new Blob(chunks.current, { type: mr.mimeType || 'audio/webm' })))
      }
      mr.start()
      media.current = mr
    } catch {
      setError('Microphone access was blocked. Allow the microphone in your browser settings and try again.')
      return
    }
    const C = RecCtor()
    if (C) {
      const r = new C()
      r.lang = lang
      r.continuous = true
      r.interimResults = true
      r.onresult = (e) => {
        let inter = ''
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i]
          if (res.isFinal) finalText.current += res[0].transcript.trim() + ' '
          else inter += res[0].transcript
        }
        setTranscript(finalText.current.trim())
        setInterim(inter)
      }
      // Chrome stops recognition after silences; restart while still recording.
      r.onend = () => wantRec.current && setTimeout(() => wantRec.current && r.start(), 100)
      r.onerror = (e) => e.error === 'not-allowed' && (wantRec.current = false)
      rec.current = r
      wantRec.current = true
      try {
        r.start()
      } catch {
        /* already started */
      }
    }
    started.current = Date.now()
    setSeconds(0)
    timer.current = window.setInterval(() => setSeconds(Math.round((Date.now() - started.current) / 1000)), 250)
    setRecording(true)
  }, [audioUrl, lang])

  const stop = useCallback(() => {
    wantRec.current = false
    clearInterval(timer.current)
    setSeconds(Math.round((Date.now() - started.current) / 1000))
    try {
      rec.current?.stop()
    } catch {
      /* ignore */
    }
    if (media.current?.state === 'recording') media.current.stop()
    setInterim('')
    setRecording(false)
  }, [])

  useEffect(() => () => {
    wantRec.current = false
    clearInterval(timer.current)
    rec.current?.abort()
    if (media.current?.state === 'recording') media.current.stop()
  }, [])

  return { recording, audioUrl, transcript, setTranscript, interim, error, seconds, start, stop }
}

/** Word-level comparison of what was said against the target line. */
export function compareWords(target: string, said: string) {
  const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(Boolean)
  const t = norm(target)
  const s = new Set(norm(said))
  const words = target.split(/\s+/).map((w) => ({ w, ok: s.has(norm(w)[0] ?? '') }))
  const score = t.length ? Math.round((t.filter((w) => s.has(w)).length / t.length) * 100) : 0
  return { words, score }
}
