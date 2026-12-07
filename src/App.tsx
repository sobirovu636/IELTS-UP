import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router'
import { DEMO } from './lib/api'

const Router = DEMO ? HashRouter : BrowserRouter
import { AuthProvider, useAuth } from './lib/auth'
import Landing from './landing/Landing'
import AuthPage from './auth/AuthPage'
import AppShell from './app/AppShell'
import Onboarding from './app/Onboarding'
import Dashboard from './app/pages/Dashboard'
import QBank from './app/practice/QBank'
import Runner from './app/practice/Runner'
import Tutor from './app/tutor/Tutor'
import Mistakes from './app/pages/Mistakes'
import Writing from './app/pages/Writing'
import Settings from './app/pages/Settings'
import Tests from './app/tests/Tests'
import ReadingTest from './app/tests/ReadingTest'
import ListeningTest from './app/tests/ListeningTest'
import WritingTest from './app/tests/WritingTest'
import FullTest from './app/tests/FullTest'
import CppDemo from './pages/CppDemo'
import Speaking from './app/pages/Speaking'
import { UpMark } from './app/components/Gauge'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="min-h-dvh grid place-items-center"><UpMark size={48} thinking /></div>
  return user ? <>{children}</> : <Navigate to="/signin" replace />
}

function GuestOnly({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  return user ? <Navigate to="/app" replace /> : <>{children}</>
}

export default function App() {
  return (
    <AuthProvider>
      {DEMO && (
        <div className="bg-zest text-plum text-xs font-semibold text-center px-3 py-1.5">
          Demo version: your account and progress stay in this browser, and the AI tutor gives sample answers.
        </div>
      )}
      <Router>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/cpp" element={<CppDemo />} />
          <Route path="/signin" element={<GuestOnly><AuthPage mode="signin" /></GuestOnly>} />
          <Route path="/signup" element={<GuestOnly><AuthPage mode="signup" /></GuestOnly>} />
          <Route path="/app/welcome" element={<RequireAuth><Onboarding /></RequireAuth>} />
          <Route path="/app" element={<AppShell />}>
            <Route index element={<Dashboard />} />
            <Route path="practice" element={<QBank />} />
            <Route path="practice/run" element={<Runner />} />
            <Route path="tutor" element={<Tutor />} />
            <Route path="writing" element={<Writing />} />
            <Route path="mistakes" element={<Mistakes />} />
            <Route path="settings" element={<Settings />} />
            <Route path="tests" element={<Tests />} />
            <Route path="tests/reading/run" element={<ReadingTest />} />
            <Route path="tests/listening/run" element={<ListeningTest />} />
            <Route path="tests/writing/run" element={<WritingTest />} />
            <Route path="tests/full" element={<FullTest />} />
            <Route path="listening" element={<Navigate to="/app/tests?tab=listening" replace />} />
            <Route path="speaking" element={<Speaking />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  )
}
