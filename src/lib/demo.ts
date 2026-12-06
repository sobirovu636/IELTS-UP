// Demo mode (VITE_DEMO=1): the whole API runs in the browser with localStorage, so the app
// can be opened from a static link with no server. The AI tutor gives scripted answers.
import type { Question } from './types'

const K = 'ieltsup.demo.'
const read = <T,>(k: string, d: T): T => {
  try {
    return JSON.parse(localStorage.getItem(K + k) || 'null') ?? d
  } catch {
    return d
  }
}
const write = (k: string, v: unknown) => {
  try {
    localStorage.setItem(K + k, JSON.stringify(v))
  } catch {
    /* ignore */
  }
}

interface DemoUser {
  id: string
  email: string
  name: string
  password: string
  google: boolean
  createdAt: string
  profile: unknown
}

const pub = ({ password: _p, ...u }: DemoUser) => u
const fail = (status: number, error: string) => Object.assign(new Error(error), { status, body: { error } })

export async function demoApi(path: string, method: string, body: Record<string, unknown> = {}, token: string | null): Promise<unknown> {
  await new Promise((r) => setTimeout(r, 120))
  const users = read<Record<string, DemoUser>>('users', {})
  const me = token ? users[token] : undefined

  if (path === '/api/config') return { googleClientId: null }
  if (path === '/api/auth/signup') {
    const email = String(body.email || '').trim().toLowerCase()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw fail(400, 'Enter a valid email')
    if (String(body.password || '').length < 8) throw fail(400, 'Password needs at least 8 characters')
    if (users[email]) throw fail(409, 'An account with this email already exists')
    const u: DemoUser = { id: 'u_demo_' + Date.now(), email, name: String(body.name || '').trim() || email.split('@')[0], password: String(body.password), google: false, createdAt: new Date().toISOString(), profile: null }
    write('users', { ...users, [email]: u })
    return { token: email, user: pub(u) }
  }
  if (path === '/api/auth/login') {
    const email = String(body.email || '').trim().toLowerCase()
    const u = users[email]
    if (!u || u.password !== body.password) throw fail(401, 'Wrong email or password')
    return { token: email, user: pub(u) }
  }
  if (!me) throw fail(401, 'Please sign in again')
  if (path === '/api/me') return { user: pub(me) }
  if (path === '/api/profile') {
    const { name, ...profile } = body
    const u = { ...me, profile, name: name ? String(name) : me.name }
    write('users', { ...users, [me.email]: u })
    return { user: pub(u) }
  }
  if (path === '/api/progress') {
    const cur = read<{ rev: number; data: unknown }>('progress.' + me.email, { rev: 0, data: null })
    if (method === 'GET') return cur
    const next = { rev: cur.rev + 1, data: body.data }
    write('progress.' + me.email, next)
    return { rev: next.rev }
  }
  throw fail(404, 'Not found')
}

interface ChatBody {
  messages?: { role: string; content: string }[]
  question?: (Pick<Question, 'prompt' | 'answer' | 'evidence'> & { submitted: boolean; studentAnswer: string; instructions: string }) | null
  essay?: string
  task?: number
}

function tutorReply(b: ChatBody): string {
  const last = (b.messages?.at(-1)?.content || '').toLowerCase()
  const q = b.question
  if (q) {
    if (!q.submitted)
      return `Here’s a hint, without giving it away:\n\n- Find the **key words** in the question: *“${q.prompt}”*\n- Scan the passage for words with the **same meaning** (IELTS loves synonyms).\n- Read that sentence carefully. Does it **agree**, **contradict**, or say **nothing** about the statement?\n\nHave a go, then press *Check answer* and I’ll show you the proof.`
    return `The answer is **${q.answer[0]}**.\n\nThe proof is this line in the passage:\n\n> ${q.evidence}\n\n${q.studentAnswer && q.studentAnswer.toUpperCase() !== q.answer[0].toUpperCase() ? `You chose **${q.studentAnswer}**. A common trap is matching words that *look* the same instead of checking whether the meaning really matches. ` : 'Nice work. '}Always look for the sentence that proves your answer before you move on.\n\n*(Demo mode: the live app answers follow-up questions with real AI.)*`
  }
  if (last.includes('not given') || last.includes('false'))
    return `Great question, it’s the most common trap in IELTS Reading.\n\n- **FALSE**: the passage says the **opposite** of the statement.\n- **NOT GIVEN**: the passage says **nothing** about it, so you can’t tell if it’s true or false.\n\nA quick test: can you point to a sentence that *contradicts* the statement? If yes, it’s FALSE. If you can only find related information but no clear contradiction, it’s NOT GIVEN.`
  if (last.includes('plan') || last.includes('band 7'))
    return `Here’s a simple 4-week plan for band 7:\n\n1. **Week 1:** 20 Reading questions a day by type. Retry every mistake.\n2. **Week 2:** Add one Writing Task 2 every other day and check it.\n3. **Week 3:** Timed practice: 20 minutes per passage.\n4. **Week 4:** Full mock tests and review your weakest question type.\n\nConsistency beats long sessions: 30 minutes every day is better than 3 hours once a week.`
  if (last.includes('heading'))
    return `**Matching headings strategy:**\n\n- Read the headings first and underline the key idea in each.\n- For each paragraph, read the **first and last sentences**: the main idea is usually there.\n- Pick the heading that matches the **whole paragraph**, not just one detail.\n- Watch out for headings that repeat a word from the paragraph but change the meaning.`
  return `I’m the IELTS Up tutor. In this demo I can answer a few common questions (try *“How do I tell FALSE from NOT GIVEN?”*), and inside Practice I can explain any question using its evidence.\n\nIn the live app I answer anything about IELTS in English, Uzbek or Russian, and I can read photos of your homework.`
}

function essayReply(b: ChatBody): string {
  const words = String(b.essay || '').trim().split(/\s+/).filter(Boolean).length
  const min = b.task === 1 ? 150 : 250
  return `## Demo feedback\n\nIn the live app, IELTS Up scores your essay with AI against all four official criteria, lists your top fixes, and rewrites one paragraph at band 8.\n\nWhat I can tell you here:\n\n- **Word count:** ${words} / ${min}${words < min ? ' (too short: in the real test this lowers your Task Achievement/Response score)' : ' (good)'}\n- **Tip:** start each body paragraph with a clear topic sentence, then support it with one specific example.\n\n*Connect a Gemini API key on the live server to get real band estimates.*`
}

export async function demoStream(path: string, body: ChatBody, onText: (t: string) => void, signal?: AbortSignal) {
  const text = path === '/api/essay' ? essayReply(body) : path === '/api/speaking' ? speakingReply(body as { transcript?: string; seconds?: number }) : tutorReply(body)
  await new Promise((r) => setTimeout(r, 500))
  const parts = text.match(/\S+\s*/g) || []
  for (const p of parts) {
    if (signal?.aborted) throw Object.assign(new Error('Aborted'), { name: 'AbortError' })
    onText(p)
    await new Promise((r) => setTimeout(r, 18))
  }
}

function speakingReply(b: { transcript?: string; seconds?: number }): string {
  const words = String(b.transcript || '').trim().split(/\s+/).filter(Boolean).length
  const wpm = b.seconds ? Math.round((words / b.seconds) * 60) : 0
  return `## Demo feedback\n\nIn the live app, IELTS Up scores your answer against the IELTS Speaking criteria and gives you a band-8 model answer.\n\n- **Words:** ${words}\n- **Speed:** about ${wpm} words per minute${wpm && wpm < 90 ? ' (a little slow: aim for 110–150)' : ''}\n- **Tip:** extend your answers with a reason and an example: *“I think…, because… For example,…”*`
}
