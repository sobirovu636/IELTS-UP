import { useState } from 'react'
import { Navigate, NavLink, Outlet, useLocation } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, Bot, Gauge, Mic, MoreHorizontal, PenLine, Settings, Timer, TriangleAlert, X, Headphones } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { StoreProvider, useStore } from '../lib/store'
import { Logo, UpMark } from './components/Gauge'

const NAV = [
  { to: '/app', label: 'Dashboard', icon: Gauge, end: true },
  { to: '/app/practice', label: 'Practice', icon: BookOpen },
  { to: '/app/tutor', label: 'Tutor', icon: Bot },
  { to: '/app/writing', label: 'Writing', icon: PenLine },
  { to: '/app/mistakes', label: 'Mistakes', icon: TriangleAlert },
  { to: '/app/tests', label: 'Tests', icon: Timer },
  { to: '/app/listening', label: 'Listening', icon: Headphones, soon: true },
  { to: '/app/speaking', label: 'Speaking', icon: Mic, soon: true },
  { to: '/app/settings', label: 'Settings', icon: Settings },
]
const PHONE_BAR = NAV.slice(0, 4)

function Shell() {
  const { user } = useAuth()
  const { ready } = useStore()
  const [more, setMore] = useState(false)
  const loc = useLocation()
  const fullBleed = /\/app\/(practice|tests\/\w+)\/run/.test(loc.pathname)

  if (!ready)
    return (
      <div className="min-h-dvh grid place-items-center">
        <UpMark size={48} thinking />
      </div>
    )
  if (!user?.profile) return <Navigate to="/app/welcome" replace />
  if (fullBleed) return <Outlet />

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="hidden md:flex flex-col gap-1 border-r border-line bg-surface p-4 sticky top-0 h-dvh">
        <div className="px-2 py-2 mb-4">
          <Logo />
        </div>
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 min-h-11 font-semibold transition ${isActive ? 'bg-brand-soft text-brand' : 'text-muted hover:text-ink hover:bg-surface-2'}`
            }
          >
            <n.icon className="size-5" /> {n.label}
            {n.soon && <span className="ml-auto chip bg-surface-2 text-muted text-[10px]">Soon</span>}
          </NavLink>
        ))}
        <div className="mt-auto text-xs text-muted px-3">Bands are estimates.</div>
      </aside>

      <main className={`min-w-0 ${fullBleed ? '' : 'pb-24 md:pb-0'}`}>
        <Outlet />
      </main>

      {!fullBleed && (
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur border-t border-line pb-safe" aria-label="Main">
          <div className="grid grid-cols-5">
            {PHONE_BAR.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold min-h-14 ${isActive ? 'text-brand' : 'text-muted'}`}>
                <n.icon className="size-[22px]" />
                {n.label}
              </NavLink>
            ))}
            <button onClick={() => setMore(true)} className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold text-muted min-h-14">
              <MoreHorizontal className="size-[22px]" /> More
            </button>
          </div>
        </nav>
      )}

      <AnimatePresence>
        {more && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-plum/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMore(false)} />
            <motion.div
              role="dialog"
              aria-label="More"
              className="fixed z-50 inset-x-0 bottom-0 bg-surface rounded-t-3xl p-4 pb-safe"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            >
              <div className="flex items-center justify-between mb-2 px-1">
                <span className="display font-bold text-lg">More</span>
                <button className="btn-ghost min-h-10 px-3" onClick={() => setMore(false)} aria-label="Close">
                  <X className="size-5" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2 pb-3">
                {NAV.slice(4).map((n) => (
                  <NavLink key={n.to} to={n.to} onClick={() => setMore(false)} className="panel flex flex-col items-center gap-1.5 py-4 text-sm font-semibold relative">
                    <n.icon className="size-6 text-brand" />
                    {n.label}
                    {n.soon && <span className="absolute top-1.5 right-1.5 chip bg-zest text-plum text-[9px] px-1.5 py-0">Soon</span>}
                  </NavLink>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function AppShell() {
  const { user, loading } = useAuth()
  if (loading)
    return (
      <div className="min-h-dvh grid place-items-center">
        <UpMark size={48} thinking />
      </div>
    )
  if (!user) return <Navigate to="/signin" replace />
  return (
    <StoreProvider email={user.email} key={user.email}>
      <Shell />
    </StoreProvider>
  )
}

export function PageHeader({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3 mb-5">
      <div className="min-w-0">
        <h1 className="display text-[28px] sm:text-3xl font-extrabold leading-tight">{title}</h1>
        {sub && <p className="text-muted mt-1">{sub}</p>}
      </div>
      {right}
    </div>
  )
}
