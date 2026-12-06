// Full practice test: Listening → Reading → Writing in one sitting, like test day.
import { roundBand } from './ielts'

export type FullSkill = 'listening' | 'reading' | 'writing'
export const FULL_STEPS: { skill: FullSkill; id: string; label: string; minutes: number }[] = [
  { skill: 'listening', id: 'listening-1', label: 'Listening', minutes: 30 },
  { skill: 'reading', id: 'reading-mock-1', label: 'Reading', minutes: 60 },
  { skill: 'writing', id: 'writing-1', label: 'Writing', minutes: 60 },
]
export interface FullState { startedAt: number; bands: Partial<Record<FullSkill, number>> }
const KEY = 'ieltsup.full'

export function getFull(): FullState | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) || 'null')
  } catch {
    return null
  }
}
export function startFull() {
  const s: FullState = { startedAt: Date.now(), bands: {} }
  localStorage.setItem(KEY, JSON.stringify(s))
  for (const st of FULL_STEPS) localStorage.removeItem(`ieltsup.mock.${st.id}`)
  return s
}
export function setFullBand(skill: FullSkill, band: number) {
  const s = getFull()
  if (!s) return
  s.bands[skill] = band
  localStorage.setItem(KEY, JSON.stringify(s))
}
export const clearFull = () => localStorage.removeItem(KEY)
export const nextStep = (s: FullState | null) => FULL_STEPS.find((st) => s?.bands[st.skill] == null)
export const runUrl = (st: (typeof FULL_STEPS)[number]) => `/app/tests/${st.skill}/run?id=${st.id}&mode=exam&full=1`

// Overall band: average of the four skills, rounded the IELTS way. Speaking comes from the Speaking Lab.
export function overall(bands: (number | null | undefined)[]) {
  const k = bands.filter((b): b is number => b != null)
  return k.length ? roundBand(k.reduce((a, b) => a + b, 0) / k.length) : null
}
