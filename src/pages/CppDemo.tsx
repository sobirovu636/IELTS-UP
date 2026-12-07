// Hidden page (/cpp) for presenting the C++ engine: run it live and show its source.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import source from '../../cpp/scoring.hpp?raw'
import { cpp, engineInfo, engineReady, loadEngine, onEngine } from '../lib/engine'
import { UpMark } from '../app/components/Gauge'

// ---------- C++ source helpers ----------

function extract(name: string): string {
  if (name === 'tables') {
    const a = source.indexOf('struct BandStep')
    const b = source.indexOf('const int TABLE_ROWS')
    return source.slice(a, source.indexOf('\n', b) + 1)
  }
  const re = new RegExp(`^inline[^\\n]*\\b${name}\\(`, 'm')
  const m = re.exec(source)
  if (!m) return `// ${name} not found`
  // include the comment lines just above the function
  let start = m.index
  const lines = source.slice(0, start).split('\n')
  lines.pop()
  while (lines.length && lines[lines.length - 1].trim().startsWith('//')) start -= lines.pop()!.length + 1
  let i = source.indexOf('{', m.index), depth = 0
  for (; i < source.length; i++) {
    if (source[i] === '{') depth++
    else if (source[i] === '}' && --depth === 0) break
  }
  return source.slice(start, i + 1)
}

const KEYWORDS = new Set('inline const int double bool char return if else for while do switch case default break continue struct namespace true false void unsigned long'.split(' '))
function highlight(code: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /(\/\/[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)|(#\w+)/g
  let last = 0, m: RegExpExecArray | null, k = 0
  while ((m = re.exec(code))) {
    if (m.index > last) out.push(code.slice(last, m.index))
    const [t] = m
    const cls = m[1] ? 'text-[#8b85a8] italic' : m[2] ? 'text-[#D4FF3A]' : m[3] ? 'text-[#ffb86b]' : m[5] ? 'text-[#ff8fb1]' : KEYWORDS.has(t) ? 'text-[#A594FF] font-semibold' : /^[A-Z_]{3,}$/.test(t) ? 'text-[#7fdbca]' : ''
    out.push(cls ? <span key={k++} className={cls}>{t}</span> : t)
    last = m.index + t.length
  }
  out.push(code.slice(last))
  return out
}

function lineNumberOf(snippet: string) {
  return source.slice(0, source.indexOf(snippet)).split('\n').length
}

// ---------- Timing and call log ----------

interface Call { id: number; text: string; result: string; us: number }
function timeIt<T>(f: () => T): [T, number] {
  const n = 2000
  const t0 = performance.now()
  let r = f()
  for (let i = 1; i < n; i++) r = f()
  return [r, ((performance.now() - t0) / n) * 1000]
}

const TYPES = [['0', 'True / False / Not Given'], ['1', 'Yes / No / Not Given'], ['2', 'Multiple choice'], ['3', 'Matching headings'], ['4', 'Sentence completion'], ['5', 'Short answer']]
const TYPE_CODES = ['tfng', 'ynng', 'mcq', 'headings', 'completion', 'short']
const FUNCS: Record<string, string[]> = {
  answer: ['checkAnswer', 'normalizeAnswer', 'expandShortForm'],
  band: ['rawToBand', 'lookupBand', 'tables', 'roundBand', 'writingBand', 'overallBand'],
  words: ['countWords', 'isSpaceChar'],
}

export default function CppDemo() {
  const [ready, setReady] = useState(engineReady())
  useEffect(() => {
    loadEngine()
    return onEngine(() => setReady(true))
  }, [])

  const [panel, setPanel] = useState<keyof typeof FUNCS>('answer')
  const [fn, setFn] = useState('checkAnswer')
  const [showAll, setShowAll] = useState(false)
  const [log, setLog] = useState<Call[]>([])
  const nextId = useRef(0)
  const record = (text: string, result: string, us: number) =>
    setLog((l) => [{ id: nextId.current++, text, result, us }, ...l].slice(0, 8))
  const focus = (p: keyof typeof FUNCS) => {
    if (p !== panel) {
      setPanel(p)
      setFn(FUNCS[p][0])
      setShowAll(false)
    }
  }

  // Answer checker
  const [type, setType] = useState(4)
  const [accepted, setAccepted] = useState('library')
  const [limit, setLimit] = useState(1)
  const [given, setGiven] = useState('  The Library. ')
  const answer = useMemo(() => {
    if (!ready) return null
    const answers = accepted.split(',').map((s) => s.trim()).filter(Boolean)
    const [ok, us] = timeIt(() => cpp.isCorrect(TYPE_CODES[type], given, answers, limit))
    return { ok, us, norm: cpp.normalize(given) ?? '', words: cpp.wordCount(given) ?? 0, answers }
  }, [ready, type, accepted, limit, given])
  useEffect(() => {
    if (answer) record(`checkAnswer(${TYPE_CODES[type]}, "${given}", [${answer.answers.join(', ')}], limit ${limit})`, String(answer.ok), answer.us)
  }, [answer]) // eslint-disable-line react-hooks/exhaustive-deps

  // Band calculator
  const [lRaw, setLRaw] = useState(30)
  const [rRaw, setRRaw] = useState(27)
  const [t1, setT1] = useState(6)
  const [t2, setT2] = useState(6.5)
  const [sp, setSp] = useState(6.5)
  const bands = useMemo(() => {
    if (!ready) return null
    const l = cpp.rawToBand(lRaw, 'listening')!, r = cpp.rawToBand(rRaw, 'academic')!, w = cpp.writingBand(t1, t2)!
    const [o, us] = timeIt(() => cpp.overallBand(l, r, w, sp)!)
    return { l, r, w, o, us }
  }, [ready, lRaw, rRaw, t1, t2, sp])
  useEffect(() => {
    if (bands) record(`overallBand(L ${bands.l}, R ${bands.r}, W ${bands.w}, S ${sp})`, bands.o.toFixed(1), bands.us)
  }, [bands]) // eslint-disable-line react-hooks/exhaustive-deps

  // Word counter
  const [essay, setEssay] = useState('Nowadays, more people live alone than ever before. There are several reasons for this trend.')
  const words = useMemo(() => {
    if (!ready) return null
    const [n, us] = timeIt(() => cpp.wordCount(essay)!)
    return { n, us }
  }, [ready, essay])
  useEffect(() => {
    if (words) record(`countWords(${essay.length} chars)`, String(words.n), words.us)
  }, [words]) // eslint-disable-line react-hooks/exhaustive-deps

  const code = showAll ? source : extract(fn)
  const firstLine = showAll ? 1 : lineNumberOf(code)
  const card = (p: keyof typeof FUNCS) => `panel p-4 sm:p-5 transition ${panel === p ? 'border-ultraviolet ring-2 ring-ultraviolet/20' : ''}`
  const band = (b: number) => <span className="num font-bold text-brand">{b.toFixed(1)}</span>

  return (
    <div className="min-h-dvh bg-bg">
      <header className="scope-dark bg-plum">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-5 flex flex-wrap items-center gap-3">
          <UpMark size={36} />
          <div className="flex-1 min-w-0">
            <h1 className="display text-white text-xl sm:text-2xl font-extrabold">IELTS Up scoring engine</h1>
            <p className="text-white/70 text-sm">C++ compiled to WebAssembly, running live in this browser</p>
          </div>
          <span className={`chip ${ready ? 'bg-zest text-plum' : 'bg-white/10 text-white'}`}>
            {ready ? `Loaded · ${(engineInfo.bytes / 1024).toFixed(1)} KB · ${engineInfo.ms.toFixed(0)} ms · v${cpp.version()}` : 'Loading C++…'}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-5 grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-5">
        <div className="grid gap-4 content-start">
          {/* Answer checker */}
          <section className={card('answer')} onFocusCapture={() => focus('answer')} onClick={() => focus('answer')}>
            <h2 className="display font-bold text-lg">1 · Check an answer</h2>
            <div className="grid sm:grid-cols-[1fr_auto] gap-3 mt-3">
              <label className="block">
                <span className="label">Question type</span>
                <select className="input" value={type} onChange={(e) => setType(+e.target.value)}>
                  {TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="label">Word limit</span>
                <input className="input sm:w-24" type="number" min={0} max={5} value={limit} onChange={(e) => setLimit(Math.max(0, Math.min(5, +e.target.value || 0)))} />
              </label>
            </div>
            <label className="block mt-3">
              <span className="label">Accepted answers (comma separated)</span>
              <input className="input" value={accepted} onChange={(e) => setAccepted(e.target.value)} />
            </label>
            <label className="block mt-3">
              <span className="label">Student’s answer</span>
              <input className="input" value={given} onChange={(e) => setGiven(e.target.value)} />
            </label>
            {answer && (
              <div className={`mt-3 rounded-xl p-3 ${answer.ok ? 'bg-good-soft' : 'bg-bad-soft'}`} aria-live="polite">
                <div className={`font-bold ${answer.ok ? 'text-good' : 'text-bad'}`}>{answer.ok ? 'Correct' : 'Incorrect'}</div>
                <div className="text-sm mt-1">After <code>normalizeAnswer</code>: <code className="bg-surface px-1.5 py-0.5 rounded">"{answer.norm}"</code> · {answer.words} word{answer.words === 1 ? '' : 's'}</div>
              </div>
            )}
          </section>

          {/* Band calculator */}
          <section className={card('band')} onFocusCapture={() => focus('band')} onClick={() => focus('band')}>
            <h2 className="display font-bold text-lg">2 · Band calculator</h2>
            <div className="grid gap-3 mt-3">
              {([['Listening raw score', lRaw, setLRaw, 40, 1], ['Reading raw score', rRaw, setRRaw, 40, 1], ['Writing Task 1', t1, setT1, 9, 0.5], ['Writing Task 2', t2, setT2, 9, 0.5], ['Speaking', sp, setSp, 9, 0.5]] as const).map(([label, v, set, max, step]) => (
                <label key={label} className="grid grid-cols-[8.5rem_1fr_3rem] items-center gap-3 text-sm">
                  <span className="font-semibold">{label}</span>
                  <input type="range" min={0} max={max} step={step} value={v} onChange={(e) => (set as (n: number) => void)(+e.target.value)} className="accent-ultraviolet" />
                  <span className="num text-right">{step === 1 ? `${v}/40` : v.toFixed(1)}</span>
                </label>
              ))}
            </div>
            {bands && (
              <div className="grid grid-cols-5 gap-2 mt-4 text-center text-sm">
                {([['Listening', bands.l], ['Reading', bands.r], ['Writing', bands.w], ['Speaking', sp]] as const).map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-surface-2 p-2"><div className="text-xs text-muted">{k}</div>{band(v)}</div>
                ))}
                <div className="rounded-xl bg-ultraviolet text-white p-2"><div className="text-xs text-white/80">Overall</div><span className="num font-bold">{bands.o.toFixed(1)}</span></div>
              </div>
            )}
          </section>

          {/* Word counter */}
          <section className={card('words')} onFocusCapture={() => focus('words')} onClick={() => focus('words')}>
            <h2 className="display font-bold text-lg">3 · Word counter</h2>
            <textarea className="input mt-3 min-h-28 leading-relaxed" value={essay} onChange={(e) => setEssay(e.target.value)} aria-label="Essay text" />
            {words && <p className="text-sm mt-2"><span className="num font-bold text-brand text-lg">{words.n}</span> words <span className="text-muted">({words.n >= 250 ? 'enough for Task 2' : words.n >= 150 ? 'enough for Task 1' : `${150 - words.n} more for Task 1`})</span></p>}
          </section>

          {/* Call log */}
          <section className="panel p-4 sm:p-5">
            <h2 className="display font-bold text-lg">Live calls into C++</h2>
            <p className="text-xs text-muted mb-2">Each call is timed over 2,000 runs.</p>
            <ol className="grid gap-1 font-mono text-xs">
              {log.map((c) => (
                <li key={c.id} className="flex gap-2 min-w-0">
                  <span className="truncate flex-1">{c.text}</span>
                  <span className="text-brand font-semibold shrink-0">→ {c.result}</span>
                  <span className="text-muted shrink-0 w-16 text-right">{c.us < 1 ? `${(c.us * 1000).toFixed(0)} ns` : `${c.us.toFixed(1)} µs`}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* Source viewer */}
        <section className="lg:sticky lg:top-4 self-start rounded-2xl overflow-hidden border border-line bg-[#120d24]">
          <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 border-b border-white/10">
            <span className="text-white/60 text-xs font-mono mr-2 shrink-0">cpp/scoring.hpp</span>
            {FUNCS[panel].map((f) => (
              <button key={f} onClick={() => { setFn(f); setShowAll(false) }} className={`chip text-xs shrink-0 ${!showAll && fn === f ? 'bg-ultraviolet text-white' : 'bg-white/10 text-white/80 hover:bg-white/20'}`}>{f === 'tables' ? 'band tables' : `${f}()`}</button>
            ))}
            <button onClick={() => setShowAll(true)} className={`chip text-xs shrink-0 ml-auto ${showAll ? 'bg-ultraviolet text-white' : 'bg-white/10 text-white/80 hover:bg-white/20'}`}>Whole file</button>
          </div>
          <pre className="text-[12.5px] leading-[1.55] text-[#e8e4ff] overflow-auto max-h-[78dvh] p-0 m-0">
            <code className="grid grid-cols-[auto_1fr]">
              {code.split('\n').map((line, i) => (
                <span key={i} className="contents">
                  <span className="select-none text-right text-white/30 pl-3 pr-3 num">{firstLine + i}</span>
                  <span className="pr-4 whitespace-pre">{highlight(line)}</span>
                </span>
              ))}
            </code>
          </pre>
        </section>
      </main>
    </div>
  )
}
