// Progress: saved locally first (per email), then synced to the server.
// PUT 4 s after the last change and on pagehide. Server copy wins on 409.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { BRAND } from '../../shared/brand.js'
import { api, ApiError, DEMO, getToken } from './api'
import type { Progress } from './types'

const empty = (): Progress => ({ answers: {}, saved: [], days: [], attempts: [], chat: [], minutes: {} })
const keyFor = (email: string) => `${BRAND.storagePrefix}.progress.${email}`
export const today = () => new Date().toISOString().slice(0, 10)

interface Stored {
  rev: number
  dirty: boolean
  data: Progress
}

interface StoreCtx {
  progress: Progress
  ready: boolean
  update: (fn: (p: Progress) => Progress) => void
}
const Ctx = createContext<StoreCtx>(null as unknown as StoreCtx)
export const useStore = () => useContext(Ctx)

// Photos never go to the cloud copy.
const forCloud = (p: Progress): Progress => ({ ...p, chat: p.chat.slice(-60).map(({ images: _images, ...m }) => m) })

export function StoreProvider({ email, children }: { email: string; children: ReactNode }) {
  const load = (): Stored => {
    try {
      const s = JSON.parse(localStorage.getItem(keyFor(email)) || 'null')
      if (s?.data) return { ...s, data: { ...empty(), ...s.data } }
    } catch {
      /* ignore */
    }
    return { rev: 0, dirty: false, data: empty() }
  }
  const ref = useRef<Stored>(load())
  const [progress, setProgress] = useState<Progress>(ref.current.data)
  const [ready, setReady] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  const persist = () => {
    try {
      localStorage.setItem(keyFor(email), JSON.stringify(ref.current))
    } catch {
      // quota: drop photos from local chat history and retry
      ref.current.data = forCloud(ref.current.data)
      localStorage.setItem(keyFor(email), JSON.stringify(ref.current))
    }
  }

  const push = useCallback(async () => {
    if (!ref.current.dirty) return
    const sent = ref.current.data
    try {
      const r = await api<{ rev: number }>('/api/progress', { method: 'PUT', body: { baseRev: ref.current.rev, data: forCloud(sent) } })
      ref.current.rev = r.rev
      if (ref.current.data === sent) ref.current.dirty = false
      persist()
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        const server = e.body as { rev: number; data: Progress }
        ref.current = { rev: server.rev, dirty: false, data: { ...empty(), ...server.data } }
        persist()
        setProgress(ref.current.data)
      }
      // offline: stay dirty, retry on next change / reconnect
    }
  }, [email]) // eslint-disable-line react-hooks/exhaustive-deps

  // Initial pull (AppShell waits up to 5 s for this)
  useEffect(() => {
    let alive = true
    const t = setTimeout(() => alive && setReady(true), 5000)
    api<{ rev: number; data: Progress | null }>('/api/progress')
      .then((s) => {
        if (!alive) return
        if (s.data && s.rev > ref.current.rev && !ref.current.dirty) {
          ref.current = { rev: s.rev, dirty: false, data: { ...empty(), ...s.data, chat: ref.current.data.chat.length ? ref.current.data.chat : s.data.chat || [] } }
          persist()
          setProgress(ref.current.data)
        } else if (ref.current.dirty || (!s.data && ref.current.rev === 0 && Object.keys(ref.current.data.answers).length)) {
          ref.current.rev = Math.max(ref.current.rev, s.rev)
          ref.current.dirty = true
          void push()
        }
      })
      .catch(() => {})
      .finally(() => {
        clearTimeout(t)
        alive && setReady(true)
      })
    return () => {
      alive = false
    }
  }, [email]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onHide = () => {
      if (!ref.current.dirty || DEMO) return
      fetch('/api/progress', {
        method: 'POST',
        keepalive: true,
        headers: { 'content-type': 'application/json', authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ baseRev: ref.current.rev, data: forCloud(ref.current.data) }),
      }).catch(() => {})
    }
    const onOnline = () => void push()
    window.addEventListener('pagehide', onHide)
    window.addEventListener('online', onOnline)
    return () => {
      window.removeEventListener('pagehide', onHide)
      window.removeEventListener('online', onOnline)
    }
  }, [push])

  const update = useCallback(
    (fn: (p: Progress) => Progress) => {
      const next = fn(ref.current.data)
      ref.current = { ...ref.current, dirty: true, data: next }
      persist()
      setProgress(next)
      clearTimeout(timer.current)
      timer.current = window.setTimeout(push, 4000)
    },
    [push] // eslint-disable-line react-hooks/exhaustive-deps
  )

  return <Ctx.Provider value={{ progress, ready, update }}>{children}</Ctx.Provider>
}

// Streak = consecutive days with activity ending today or yesterday.
export function streak(days: string[]): number {
  const set = new Set(days)
  const d = new Date()
  if (!set.has(today())) d.setDate(d.getDate() - 1)
  let n = 0
  while (set.has(d.toISOString().slice(0, 10))) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}

export const markActive = (p: Progress): Progress => (p.days.includes(today()) ? p : { ...p, days: [...p.days, today()].slice(-400) })
