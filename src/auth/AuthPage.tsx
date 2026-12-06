import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Logo } from '../app/components/Gauge'
import { useAuth } from '../lib/auth'
import { api } from '../lib/api'

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (o: Record<string, unknown>) => void
          renderButton: (el: HTMLElement, o: Record<string, unknown>) => void
        }
      }
    }
  }
}

function GoogleButton({ onError }: { onError: (m: string) => void }) {
  const { google } = useAuth()
  const nav = useNavigate()
  const ref = useRef<HTMLDivElement>(null)
  const [clientId, setClientId] = useState<string | null>(null)

  useEffect(() => {
    api<{ googleClientId: string | null }>('/api/config').then((c) => setClientId(c.googleClientId)).catch(() => {})
  }, [])

  useEffect(() => {
    if (!clientId || !ref.current) return
    const init = () => {
      window.google!.accounts.id.initialize({
        client_id: clientId,
        ux_mode: 'popup',
        callback: async (r: { credential: string }) => {
          try {
            await google(r.credential)
            nav('/app')
          } catch (e) {
            onError((e as Error).message)
          }
        },
      })
      window.google!.accounts.id.renderButton(ref.current!, { theme: 'outline', size: 'large', width: 320, text: 'continue_with', shape: 'pill' })
    }
    if (window.google) return init()
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'
    s.async = true
    s.onload = init
    document.head.appendChild(s)
  }, [clientId]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!clientId) return null
  return (
    <>
      <div className="flex items-center gap-3 text-xs text-muted my-1">
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>
      <div ref={ref} className="flex justify-center min-h-11" />
    </>
  )
}

export default function AuthPage({ mode }: { mode: 'signin' | 'signup' }) {
  const { login, signup } = useAuth()
  const nav = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const isUp = mode === 'signup'

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (isUp) await signup(name, email, password)
      else await login(email, password)
      nav('/app')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-dvh grid md:grid-cols-2">
      <div className="scope-dark bg-plum hidden md:flex flex-col justify-between p-10 relative overflow-hidden">
        <div className="absolute -top-32 -right-24 size-[420px] rounded-full bg-ultraviolet/40 blur-[110px]" aria-hidden />
        <Link to="/" className="relative">
          <Logo dark />
        </Link>
        <div className="relative">
          <p className="display text-white text-4xl font-extrabold leading-tight">
            Small steps.
            <br />
            <span className="text-zest">Big band jumps.</span>
          </p>
          <p className="text-white/70 mt-4 max-w-sm">Ten minutes a day with a tutor that always shows its evidence.</p>
        </div>
        <p className="relative text-xs text-white/60">All bands are estimates.</p>
      </div>
      <div className="flex items-center justify-center p-5">
        <div className="w-full max-w-sm">
          <Link to="/" className="md:hidden inline-block mb-8">
            <Logo />
          </Link>
          <h1 className="display text-3xl font-extrabold">{isUp ? 'Create your account' : 'Welcome back'}</h1>
          <p className="text-muted mt-1 mb-6">{isUp ? 'Free while in early access.' : 'Sign in to keep your streak going.'}</p>
          <form onSubmit={submit} className="grid gap-4" noValidate>
            {isUp && (
              <div>
                <label className="label" htmlFor="name">Name</label>
                <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </div>
            )}
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isUp ? 'new-password' : 'current-password'}
                required
                minLength={8}
              />
              {isUp && <p className="text-xs text-muted mt-1.5">At least 8 characters.</p>}
            </div>
            {error && (
              <p role="alert" className="text-sm text-bad bg-bad-soft rounded-xl px-3 py-2">
                {error}
              </p>
            )}
            <button className="btn-primary" disabled={busy || !email || !password}>
              {busy ? 'Please wait…' : isUp ? 'Create account' : 'Sign in'}
            </button>
            <GoogleButton onError={setError} />
          </form>
          <p className="text-sm text-muted mt-6 text-center">
            {isUp ? 'Already have an account?' : 'New here?'}{' '}
            <Link to={isUp ? '/signin' : '/signup'} className="text-brand font-semibold underline-offset-2 hover:underline">
              {isUp ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
