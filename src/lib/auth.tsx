import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, getToken, setToken } from './api'
import type { Profile, User } from './types'

interface AuthCtx {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  signup: (name: string, email: string, password: string) => Promise<void>
  google: (credential: string) => Promise<void>
  logout: () => void
  saveProfile: (p: Partial<Profile> & { name?: string }) => Promise<void>
}

const Ctx = createContext<AuthCtx>(null as unknown as AuthCtx)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(!!getToken())

  useEffect(() => {
    if (!getToken()) return
    api<{ user: User }>('/api/me')
      .then((r) => setUser(r.user))
      .catch((e) => e.status === 401 && setToken(null))
      .finally(() => setLoading(false))
  }, [])

  const done = (r: { token: string; user: User }) => {
    setToken(r.token)
    setUser(r.user)
  }

  const login = useCallback(async (email: string, password: string) => done(await api('/api/auth/login', { body: { email, password } })), [])
  const signup = useCallback(async (name: string, email: string, password: string) => done(await api('/api/auth/signup', { body: { name, email, password } })), [])
  const google = useCallback(async (credential: string) => done(await api('/api/auth/google', { body: { credential } })), [])
  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
  }, [])
  const saveProfile = useCallback(
    async (p: Partial<Profile> & { name?: string }) => {
      const r = await api<{ user: User }>('/api/profile', { method: 'PUT', body: { ...(user?.profile || {}), ...p } })
      setUser(r.user)
    },
    [user]
  )

  return <Ctx.Provider value={{ user, loading, login, signup, google, logout, saveProfile }}>{children}</Ctx.Provider>
}
