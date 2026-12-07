import type { Question, QType } from './types'
import { cpp } from './engine'

// Scoring runs in the C++ engine (cpp/scoring.cpp, compiled to WebAssembly) once it has loaded.
// The TypeScript below is the fallback and the reference the C++ is tested against.

// Raw score (out of 40) -> band. Approximate: always show as "estimate".
const LISTENING: [number, number][] = [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [11, 4], [8, 3.5], [6, 3], [4, 2.5]]
const READING_ACADEMIC: [number, number][] = [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5]]
const READING_GENERAL: [number, number][] = [[40, 9], [39, 8.5], [37, 8], [36, 7.5], [34, 7], [32, 6.5], [30, 6], [27, 5.5], [23, 5], [19, 4.5], [15, 4], [12, 3.5], [9, 3], [6, 2.5]]

export function rawToBand(raw: number, table: 'listening' | 'academic' | 'general'): number {
  const c = cpp.rawToBand(raw, table)
  if (c != null) return c
  const t = table === 'listening' ? LISTENING : table === 'general' ? READING_GENERAL : READING_ACADEMIC
  for (const [min, band] of t) if (raw >= min) return band
  return raw > 0 ? 2 : 0
}

// Overall band: average, .25 -> up to .5, .75 -> up to next whole, otherwise nearest half below.
export function roundBand(avg: number): number {
  const c = cpp.roundBand(avg)
  if (c != null) return c
  const whole = Math.floor(avg)
  const frac = +(avg - whole).toFixed(3)
  if (frac < 0.25) return whole
  if (frac < 0.75) return whole + 0.5
  return whole + 1
}

export const fmtBand = (b: number | null | undefined) => (b == null || Number.isNaN(b) ? '–' : b.toFixed(1))

export const TYPE_LABEL: Record<QType, string> = {
  tfng: 'True / False / Not Given',
  ynng: 'Yes / No / Not Given',
  mcq: 'Multiple choice',
  headings: 'Matching headings',
  completion: 'Sentence completion',
  short: 'Short answer',
}

export const TYPE_SHORT: Record<QType, string> = {
  tfng: 'TFNG', ynng: 'YNNG', mcq: 'MCQ', headings: 'Headings', completion: 'Completion', short: 'Short answer',
}

const norm = (s: string) =>
  s.toLowerCase().trim().replace(/\s+/g, ' ').replace(/[.]$/, '').replace(/^(a|an|the) /, '')

const TFNG_MAP: Record<string, string> = { t: 'true', f: 'false', ng: 'not given', y: 'yes', n: 'no' }

export function wordCount(s: string) {
  const c = cpp.wordCount(s)
  if (c != null) return c
  return s.trim().split(/\s+/).filter(Boolean).length
}

export function isCorrect(q: Question, given: string): boolean {
  const c = cpp.isCorrect(q.type, given, q.answer, q.wordLimit)
  if (c != null) return c
  let g = norm(given)
  if (!g) return false
  if (q.type === 'tfng' || q.type === 'ynng') g = TFNG_MAP[g] ?? g
  if (q.wordLimit && wordCount(given) > q.wordLimit) return false
  return q.answer.some((a) => norm(a) === g)
}

// Estimated reading band from practice accuracy (weighted toward recent answers). Rough; label as estimate.
export function practiceBand(correct: number, total: number): number | null {
  if (total < 5) return null
  const pct = correct / total
  return rawToBand(Math.round(pct * 40), 'academic')
}

// Writing band: Task 2 counts twice as much as Task 1.
export function writingBand(t1: number, t2: number): number {
  return cpp.writingBand(t1, t2) ?? roundBand((t1 + 2 * t2) / 3)
}
