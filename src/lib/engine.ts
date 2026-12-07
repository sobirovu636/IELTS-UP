// Loads the C++ scoring engine (cpp/scoring.cpp → public/wasm/scoring.wasm).
// Until it has loaded, or if WebAssembly is unavailable, the TypeScript rules in ielts.ts are used.

interface Exports {
  memory: WebAssembly.Memory
  scratch_ptr(): number
  scratch_size(): number
  word_count(off: number, len: number): number
  is_correct(type: number, go: number, gl: number, ao: number, al: number, wordLimit: number): number
  raw_to_band(raw: number, table: number): number
  round_band(avg: number): number
  writing_band(t1: number, t2: number): number
  overall_band(l: number, r: number, w: number, s: number): number
  normalize_answer(off: number, len: number, outOff: number): number
  engine_version(): number
}

let ex: Exports | null = null
export let engineInfo = { bytes: 0, ms: 0 }
const enc = new TextEncoder()
const listeners = new Set<() => void>()

export const engineReady = () => ex !== null
export const onEngine = (f: () => void) => (listeners.add(f), () => void listeners.delete(f))

export async function loadEngine() {
  if (ex || typeof WebAssembly === 'undefined') return
  try {
    const t0 = performance.now()
    const res = await fetch(`${import.meta.env.BASE_URL}wasm/scoring.wasm`)
    const buf = await res.arrayBuffer()
    const { instance } = await WebAssembly.instantiate(buf, {})
    engineInfo = { bytes: buf.byteLength, ms: performance.now() - t0 }
    ex = instance.exports as unknown as Exports
    listeners.forEach((f) => f())
  } catch (err) {
    console.warn('C++ engine unavailable, using TypeScript scoring', err)
  }
}

// Write strings into the engine's scratch buffer; returns [offset, length] pairs, or null if too big.
function put(strs: string[]): [number, number][] | null {
  if (!ex) return null
  const mem = new Uint8Array(ex.memory.buffer, ex.scratch_ptr(), ex.scratch_size())
  let off = 0
  const out: [number, number][] = []
  for (const s of strs) {
    const r = enc.encodeInto(s, mem.subarray(off))
    if (r.read !== s.length) return null
    out.push([off, r.written])
    off += r.written
  }
  return out
}

const TYPES = ['tfng', 'ynng', 'mcq', 'headings', 'completion', 'short']
const TABLES = ['listening', 'academic', 'general']

export const cpp = {
  wordCount(s: string): number | null {
    const p = put([s])
    return p && ex ? ex.word_count(p[0][0], p[0][1]) : null
  },
  isCorrect(type: string, given: string, answers: string[], wordLimit: number | null | undefined): boolean | null {
    const t = TYPES.indexOf(type)
    const p = t >= 0 ? put([given, answers.join('\n')]) : null
    return p && ex ? ex.is_correct(t, p[0][0], p[0][1], p[1][0], p[1][1], wordLimit || 0) === 1 : null
  },
  rawToBand: (raw: number, table: string) => (ex ? ex.raw_to_band(raw, Math.max(0, TABLES.indexOf(table))) : null),
  roundBand: (avg: number) => (ex ? ex.round_band(avg) : null),
  writingBand: (t1: number, t2: number) => (ex ? ex.writing_band(t1, t2) : null),
  overallBand: (l: number, r: number, w: number, s: number) => (ex ? ex.overall_band(l, r, w, s) : null),
  normalize(s: string): string | null {
    const p = put([s])
    if (!p || !ex) return null
    const outOff = 32 * 1024
    const n = ex.normalize_answer(p[0][0], p[0][1], outOff)
    return new TextDecoder().decode(new Uint8Array(ex.memory.buffer, ex.scratch_ptr() + outOff, n))
  },
  version: () => (ex ? ex.engine_version() : null),
}
