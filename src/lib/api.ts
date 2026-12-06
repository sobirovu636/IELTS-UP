import { demoApi, demoStream } from './demo'
export const DEMO = import.meta.env.VITE_DEMO === '1'

const TOKEN_KEY = 'ieltsup.token'
export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (t: string | null) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY))

export class ApiError extends Error {
  status: number
  body: unknown
  constructor(status: number, message: string, body: unknown) {
    super(message)
    this.status = status
    this.body = body
  }
}

export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const t = getToken()
  if (DEMO) {
    try {
      return (await demoApi(path, opts.method || (opts.body ? 'POST' : 'GET'), opts.body as Record<string, unknown>, t)) as T
    } catch (e) {
      const err = e as Error & { status: number; body: unknown }
      throw new ApiError(err.status, err.message, err.body)
    }
  }
  const res = await fetch(path, {
    method: opts.method || (opts.body ? 'POST' : 'GET'),
    signal: opts.signal,
    headers: { 'content-type': 'application/json', ...(t ? { authorization: `Bearer ${t}` } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(res.status, (data as { error?: string }).error || `Request failed (${res.status})`, data)
  return data as T
}

// Streams a text/plain response, calling onText with each chunk.
export async function streamText(path: string, body: unknown, onText: (t: string) => void, signal?: AbortSignal) {
  if (DEMO) return demoStream(path, body as Parameters<typeof demoStream>[1], onText, signal)
  const t = getToken()
  const res = await fetch(path, {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', ...(t ? { authorization: `Bearer ${t}` } : {}) },
    body: JSON.stringify(body),
  })
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => ({}))
    throw new ApiError(res.status, (data as { error?: string }).error || `Request failed (${res.status})`, data)
  }
  const reader = res.body.getReader()
  const dec = new TextDecoder()
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    onText(dec.decode(value, { stream: true }))
  }
}
