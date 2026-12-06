// IELTS Up server: serves the built React app (dist/) and the /api routes on one port.
import express from 'express'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import * as kv from './kv.js'
import { streamReply, TUTOR_PROMPT, ESSAY_PROMPT, SPEAKING_PROMPT } from './ai.js'
import { BRAND } from '../shared/brand.js'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const PORT = Number(process.env.PORT) || 3000
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-me'
if (!process.env.JWT_SECRET) console.warn('[auth] JWT_SECRET not set: using a dev secret. Set it in production.')

const app = express()
app.disable('x-powered-by')
app.use(express.json({ limit: '12mb' }))
app.use(express.text({ type: 'text/plain', limit: '2mb' })) // sendBeacon bodies

const userId = (email) => 'u_' + crypto.createHash('sha256').update(email.toLowerCase()).digest('hex').slice(0, 24)
const normEmail = (e) => String(e || '').trim().toLowerCase()
const sign = (email) => jwt.sign({ email }, JWT_SECRET, { expiresIn: '60d' })
const publicUser = (u) => u && { id: u.id, email: u.email, name: u.name, google: !!u.google, createdAt: u.createdAt, profile: u.profile || null }

async function auth(req, res, next) {
  const h = req.headers.authorization || ''
  const token = h.startsWith('Bearer ') ? h.slice(7) : req.query.t
  try {
    const { email } = jwt.verify(String(token || ''), JWT_SECRET)
    const user = await kv.get(`user:${email}`)
    if (!user) return res.status(401).json({ error: 'Account not found' })
    req.user = user
    next()
  } catch {
    res.status(401).json({ error: 'Please sign in again' })
  }
}

// Small in-memory rate limit for auth and AI routes.
const hits = new Map()
const limit = (max, windowMs) => (req, res, next) => {
  const key = req.ip + req.path
  const now = Date.now()
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs)
  arr.push(now)
  hits.set(key, arr)
  if (arr.length > max) return res.status(429).json({ error: 'Too many requests, slow down a little.' })
  next()
}

// ---------- Auth ----------
app.post('/api/auth/signup', limit(10, 60_000), async (req, res) => {
  const email = normEmail(req.body.email)
  const { password, name } = req.body
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email' })
  if (!password || String(password).length < 8) return res.status(400).json({ error: 'Password needs at least 8 characters' })
  if (await kv.get(`user:${email}`)) return res.status(409).json({ error: 'An account with this email already exists' })
  const user = {
    id: userId(email),
    email,
    name: String(name || '').trim().slice(0, 60) || email.split('@')[0],
    passwordHash: await bcrypt.hash(String(password), 10),
    createdAt: new Date().toISOString(),
    profile: null,
  }
  await kv.set(`user:${email}`, user)
  res.json({ token: sign(email), user: publicUser(user) })
})

app.post('/api/auth/login', limit(10, 60_000), async (req, res) => {
  const email = normEmail(req.body.email)
  const user = await kv.get(`user:${email}`)
  if (!user?.passwordHash || !(await bcrypt.compare(String(req.body.password || ''), user.passwordHash)))
    return res.status(401).json({ error: 'Wrong email or password' })
  res.json({ token: sign(email), user: publicUser(user) })
})

// Google sign-in: verify the ID token with Google, then upsert the user.
app.get('/api/config', (_req, res) => res.json({ googleClientId: process.env.GOOGLE_CLIENT_ID || null }))

app.post('/api/auth/google', limit(10, 60_000), async (req, res) => {
  const cid = process.env.GOOGLE_CLIENT_ID
  if (!cid) return res.status(400).json({ error: 'Google sign-in is not configured' })
  try {
    const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(req.body.credential || ''))
    const info = await r.json()
    if (!r.ok || info.aud !== cid || info.email_verified !== 'true') throw new Error('bad token')
    const email = normEmail(info.email)
    let user = await kv.get(`user:${email}`)
    if (!user) {
      user = { id: userId(email), email, name: info.name || email.split('@')[0], google: true, createdAt: new Date().toISOString(), profile: null }
    } else user.google = true
    await kv.set(`user:${email}`, user)
    res.json({ token: sign(email), user: publicUser(user) })
  } catch {
    res.status(401).json({ error: 'Google sign-in failed' })
  }
})

app.get('/api/me', auth, (req, res) => res.json({ user: publicUser(req.user) }))

app.put('/api/profile', auth, async (req, res) => {
  const p = req.body || {}
  const profile = {
    module: p.module === 'general' ? 'general' : 'academic',
    level: Math.min(9, Math.max(3, Number(p.level) || 5)),
    targetBand: Math.min(9, Math.max(4, Number(p.targetBand) || 7)),
    examDate: p.examDate ? String(p.examDate).slice(0, 10) : null,
    dailyMinutes: Math.min(240, Math.max(5, Number(p.dailyMinutes) || 30)),
    theme: ['light', 'dark', 'system'].includes(p.theme) ? p.theme : 'system',
  }
  const user = { ...req.user, profile, name: p.name ? String(p.name).slice(0, 60) : req.user.name }
  await kv.set(`user:${user.email}`, user)
  res.json({ user: publicUser(user) })
})

// ---------- Progress sync (rev + 409) ----------
app.get('/api/progress', auth, async (req, res) => {
  res.json((await kv.get(`progress:${req.user.email}`)) || { rev: 0, data: null })
})

async function saveProgress(req, res) {
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body
  const key = `progress:${req.user.email}`
  const current = (await kv.get(key)) || { rev: 0, data: null }
  if (Number(body.baseRev) < current.rev) return res.status(409).json(current)
  const next = { rev: current.rev + 1, data: body.data, updatedAt: new Date().toISOString() }
  await kv.set(key, next)
  res.json({ rev: next.rev })
}
app.put('/api/progress', auth, saveProgress)
app.post('/api/progress', auth, saveProgress) // keepalive/beacon on pagehide

// ---------- AI ----------
function streamHeaders(res) {
  res.setHeader('content-type', 'text/plain; charset=utf-8')
  res.setHeader('cache-control', 'no-cache, no-transform')
  res.setHeader('x-accel-buffering', 'no')
  res.flushHeaders?.()
}

function questionContext(q) {
  if (!q) return ''
  const lines = ['CURRENT QUESTION (the student is looking at this):']
  if (q.passage) lines.push(`Passage excerpt:\n${String(q.passage).slice(0, 4000)}`)
  if (q.instructions) lines.push(`Instructions: ${q.instructions}`)
  lines.push(`Question: ${q.prompt}`)
  if (q.options?.length) lines.push(`Options: ${q.options.join(' | ')}`)
  if (q.studentAnswer) lines.push(`Student's answer: ${q.studentAnswer}`)
  if (q.submitted && q.answer) {
    lines.push(`VERIFIED correct answer: ${q.answer.join(' / ')}`)
    if (q.evidence) lines.push(`Evidence in passage: "${q.evidence}"`)
  } else lines.push('The student has not submitted yet: guide them with hints, do not give the answer away unless they ask for it.')
  return lines.join('\n')
}

app.post('/api/chat', auth, limit(30, 60_000), async (req, res) => {
  const msgs = (req.body.messages || []).slice(-20).map((m) => ({
    role: m.role === 'assistant' ? 'assistant' : 'user',
    content: String(m.content || '').slice(0, 8000),
    images: (m.images || []).slice(0, 3).filter((i) => /^image\//.test(i.mime) && i.data?.length < 6_000_000),
  }))
  if (!msgs.length) return res.status(400).json({ error: 'Empty conversation' })
  const p = req.user.profile
  const system = [
    TUTOR_PROMPT,
    `Student: ${req.user.name}. ${p ? `Module: ${p.module}. Current level about ${p.level}. Target band ${p.targetBand}.` : ''}`,
    questionContext(req.body.question),
  ].join('\n\n')
  const ctrl = new AbortController()
  res.on('close', () => !res.writableFinished && ctrl.abort())
  streamHeaders(res)
  await streamReply(system, msgs, (t) => res.write(t), ctrl.signal)
  res.end()
})

app.post('/api/essay', auth, limit(10, 60_000), async (req, res) => {
  const { task, prompt, essay } = req.body
  const words = String(essay || '').trim().split(/\s+/).filter(Boolean).length
  if (words < 30) return res.status(400).json({ error: 'Write at least 30 words first' })
  const user = `IELTS Writing Task ${task === 1 ? '1' : '2'} (${req.user.profile?.module || 'academic'}).
Prompt: ${String(prompt || '(not given)').slice(0, 3000)}
Word count: ${words} (minimum ${task === 1 ? 150 : 250}).

ESSAY:
${String(essay).slice(0, 12000)}`
  const ctrl = new AbortController()
  res.on('close', () => !res.writableFinished && ctrl.abort())
  streamHeaders(res)
  await streamReply(ESSAY_PROMPT, [{ role: 'user', content: user }], (t) => res.write(t), ctrl.signal)
  res.end()
})

app.post('/api/speaking', auth, limit(15, 60_000), async (req, res) => {
  const { part, question, transcript, seconds } = req.body
  const words = String(transcript || '').trim().split(/\s+/).filter(Boolean).length
  if (words < 8) return res.status(400).json({ error: 'I could not hear enough. Try speaking for longer.' })
  const wpm = seconds > 0 ? Math.round((words / Number(seconds)) * 60) : null
  const user = `IELTS Speaking Part ${[1, 2, 3].includes(Number(part)) ? part : 1}.
Question: ${String(question || '').slice(0, 1500)}
Speaking time: ${Math.round(Number(seconds) || 0)} s, ${words} words${wpm ? `, about ${wpm} words per minute` : ''}.

TRANSCRIPT:
${String(transcript).slice(0, 8000)}`
  const ctrl = new AbortController()
  res.on('close', () => !res.writableFinished && ctrl.abort())
  streamHeaders(res)
  await streamReply(SPEAKING_PROMPT, [{ role: 'user', content: user }], (t) => res.write(t), ctrl.signal)
  res.end()
})

app.get('/api/health', (_req, res) => res.json({ ok: true, name: BRAND.name, storage: kv.mode(), ai: !!process.env.GEMINI_API_KEY, time: new Date().toISOString() }))
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }))

// ---------- Static app ----------
const dist = path.join(root, 'dist')
app.use(express.static(dist, { index: false, maxAge: '1h' }))
app.get(/.*/, (_req, res) => res.sendFile(path.join(dist, 'index.html'), (err) => err && res.status(404).send('Run npm run build first.')))

await kv.init()
app.listen(PORT, () => console.log(`${BRAND.name} on http://localhost:${PORT}`))
