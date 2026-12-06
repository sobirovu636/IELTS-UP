// AI tutor engine: Gemini models first (with cooldowns), then the backup chain.
import { enabledBackups, streamOpenAI } from './backups.js'
import { BRAND } from '../shared/brand.js'

const env = process.env
// Best first. Override with GEMINI_MODELS="model-a,model-b".
const GEMINI_MODELS = (env.GEMINI_MODELS || 'gemini-flash-latest,gemini-flash-lite-latest')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

const FIRST_WORDS_MS = 10_000
const cooldown = new Map() // name -> timestamp until which it is skipped

function coolDown(name, err) {
  // 429: wait until quota resets (approximate: 1 hour unless the error says otherwise); other errors: 60 s
  const ms = err?.status === 429 ? (err.retryAfterMs ?? 60 * 60_000) : 60_000
  cooldown.set(name, Date.now() + ms)
  console.warn(`[ai] ${name} failed (${err?.message}); cooling down ${Math.round(ms / 1000)} s`)
}
const available = (name) => (cooldown.get(name) ?? 0) < Date.now()

// messages: [{role:'user'|'assistant', content, images?:[{mime,data}]}]
async function* streamGemini(model, system, messages, signal) {
  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [
      { text: m.content || ' ' },
      ...(m.images || []).map((img) => ({ inline_data: { mime_type: img.mime, data: img.data } })),
    ],
  }))
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`,
    {
      method: 'POST',
      signal,
      headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        contents,
        generationConfig: { temperature: 0.4 },
      }),
    }
  )
  if (!res.ok || !res.body) {
    const err = new Error(`gemini ${model} HTTP ${res.status}`)
    err.status = res.status
    const ra = Number(res.headers.get('retry-after'))
    if (ra) err.retryAfterMs = ra * 1000
    throw err
  }
  const reader = res.body.getReader()
  const dec = new TextDecoder()
  let buf = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buf += dec.decode(value, { stream: true })
    let i
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim()
      buf = buf.slice(i + 1)
      if (!line.startsWith('data:')) continue
      try {
        const parts = JSON.parse(line.slice(5)).candidates?.[0]?.content?.parts || []
        for (const p of parts) if (p.text) yield p.text
      } catch {
        /* ignore */
      }
    }
  }
}

function chain() {
  const out = []
  if (env.GEMINI_API_KEY) for (const m of GEMINI_MODELS) out.push({ name: `gemini:${m}`, run: (s, msgs, sig) => streamGemini(m, s, msgs, sig) })
  for (const p of enabledBackups()) {
    out.push({
      name: p.name,
      run: (s, msgs, sig) =>
        streamOpenAI(p, [{ role: 'system', content: s }, ...msgs.map((m) => ({ role: m.role, content: m.content }))], sig),
    })
  }
  return out
}

export const BREAK_MESSAGE = `${BRAND.tutor} is taking a short break, try again in a minute.`

// Streams text to `write`. Tries each model; a model that gives no first words within 10 s is skipped.
export async function streamReply(system, messages, write, clientSignal) {
  for (const step of chain()) {
    if (!available(step.name)) continue
    const ctrl = new AbortController()
    const onAbort = () => ctrl.abort()
    clientSignal?.addEventListener('abort', onAbort)
    let started = false
    const timer = setTimeout(() => !started && ctrl.abort(), FIRST_WORDS_MS)
    try {
      for await (const chunk of step.run(system, messages, ctrl.signal)) {
        started = true
        write(chunk)
      }
      if (started) return step.name
      throw new Error('empty reply')
    } catch (err) {
      if (clientSignal?.aborted) return 'aborted'
      if (started) return step.name // partial answer already sent; stop here
      coolDown(step.name, ctrl.signal.aborted ? { message: 'first-words timeout' } : err)
    } finally {
      clearTimeout(timer)
      clientSignal?.removeEventListener('abort', onAbort)
    }
  }
  write(BREAK_MESSAGE)
  return 'none'
}

export const TUTOR_PROMPT = `You are ${BRAND.tutor}, an IELTS tutor. Be brief, warm and exact.
- When a question is attached, explain using the passage. Quote the exact sentence that proves the answer. Never contradict the verified key.
- For TRUE/FALSE/NOT GIVEN and YES/NO/NOT GIVEN, explain the difference between "contradicts" (FALSE/NO) and "not mentioned" (NOT GIVEN).
- For gap-fills, respect the word limit ("NO MORE THAN TWO WORDS").
- Give bands only as estimates.
- Reply in the student's language if they write in Uzbek or Russian.
- Use short paragraphs and simple markdown (bold, bullet lists). No tables.`

export const ESSAY_PROMPT = `You are ${BRAND.tutor}, an IELTS writing examiner. Score the essay against the four official IELTS Writing criteria.
Reply in this exact markdown structure:
## Band estimate: X.X
- **Task Achievement/Response:** X.X — one line why
- **Coherence & Cohesion:** X.X — one line why
- **Lexical Resource:** X.X — one line why
- **Grammatical Range & Accuracy:** X.X — one line why

## Top fixes
For 3-5 fixes: > quoted sentence from the essay
→ better version, and one line on why.

## One paragraph at band 8
Rewrite the weakest paragraph at band 8.

Bands are estimates; round the overall to the nearest half band (.25 rounds up to .5, .75 rounds up to the next whole band). Be honest, not generous.`

export const SPEAKING_PROMPT = `You are ${BRAND.tutor}, an IELTS speaking examiner. You receive an automatic transcript of a student's spoken answer (speech-to-text, so ignore missing punctuation and small recognition errors).
Reply in this exact markdown structure:
## Band estimate: X.X
- **Fluency & Coherence:** X.X — one line why (use the words-per-minute figure and how ideas are linked)
- **Lexical Resource:** X.X — one line why
- **Grammatical Range & Accuracy:** X.X — one line why
- **Pronunciation:** not assessed from a transcript — one practical tip

## What you did well
2-3 short bullets.

## Top fixes
3 fixes: > what they said
→ a more natural, higher-band way to say it.

## A band-8 version
A short model answer (60-120 words for Part 1/3, 180-250 for Part 2) to the same question, natural and spoken in style.

Bands are estimates (overall = average of the three assessed criteria, rounded to the nearest half band). Be honest, not generous. Very short answers cannot score above 5.`
