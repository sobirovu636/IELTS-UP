import { useEffect, useState } from 'react'
import { Cpu, LogOut } from 'lucide-react'
import { engineReady, onEngine } from '../../lib/engine'
import { useAuth } from '../../lib/auth'
import { applyTheme, type Theme } from '../../lib/theme'
import { PageHeader } from '../AppShell'

export default function Settings() {
  const { user, saveProfile, logout } = useAuth()
  const p = user!.profile!
  const [name, setName] = useState(user!.name)
  const [form, setForm] = useState(p)
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => {
    setForm({ ...form, [k]: v })
    setSaved(false)
  }

  async function save() {
    setBusy(true)
    await saveProfile({ ...form, name })
    setBusy(false)
    setSaved(true)
  }

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-5 sm:py-8">
      <PageHeader title="Settings" />
      <div className="panel p-5 grid gap-5">
        <div>
          <label className="label" htmlFor="s-name">Name</label>
          <input id="s-name" className="input" value={name} onChange={(e) => { setName(e.target.value); setSaved(false) }} />
        </div>
        <Seg label="Module" value={form.module} onChange={(v) => set('module', v as 'academic' | 'general')} options={[['academic', 'Academic'], ['general', 'General Training']]} />
        <div>
          <label className="label" htmlFor="s-target">Target band: <span className="num text-brand">{form.targetBand.toFixed(1)}</span></label>
          <input id="s-target" type="range" min={4} max={9} step={0.5} value={form.targetBand} onChange={(e) => set('targetBand', +e.target.value)} className="w-full accent-[#5B3DF5] h-8" />
        </div>
        <div>
          <label className="label" htmlFor="s-date">Exam date</label>
          <input id="s-date" type="date" className="input" value={form.examDate || ''} onChange={(e) => set('examDate', e.target.value || null)} />
        </div>
        <Seg label="Daily goal" value={String(form.dailyMinutes)} onChange={(v) => set('dailyMinutes', +v)} options={[['10', '10 min'], ['20', '20 min'], ['30', '30 min'], ['60', '60 min']]} />
        <Seg
          label="Theme"
          value={form.theme}
          onChange={(v) => {
            set('theme', v as Theme)
            applyTheme(v as Theme)
          }}
          options={[['light', 'Light'], ['dark', 'Dark'], ['system', 'System']]}
        />
        <div className="flex items-center gap-3">
          <button className="btn-primary" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
          {saved && <span className="text-good text-sm font-semibold" role="status">Saved</span>}
        </div>
      </div>
      <div className="panel p-5 mt-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="font-semibold">Signed in as</div>
          <div className="text-sm text-muted truncate">{user!.email}</div>
        </div>
        <button className="btn-line text-bad shrink-0" onClick={logout}><LogOut className="size-4" /> Sign out</button>
      </div>
      <EngineStatus />
    </div>
  )
}

function Seg({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
        {options.map(([v, l]) => (
          <button key={v} onClick={() => onChange(v)} aria-pressed={value === v} className={`chip py-2 px-3.5 text-sm ${value === v ? 'bg-ultraviolet text-white' : 'bg-surface-2 text-ink hover:bg-brand-soft'}`}>{l}</button>
        ))}
      </div>
    </div>
  )
}

function EngineStatus() {
  const [ready, setReady] = useState(engineReady())
  useEffect(() => onEngine(() => setReady(true)), [])
  return (
    <div className="panel p-5 mt-4 flex items-center gap-3">
      <span className={`size-10 rounded-xl grid place-items-center shrink-0 ${ready ? 'bg-good-soft text-good' : 'bg-surface-2 text-muted'}`}><Cpu className="size-5" /></span>
      <div className="min-w-0">
        <div className="font-semibold">Scoring engine: {ready ? 'C++ (WebAssembly)' : 'TypeScript'}</div>
        <div className="text-sm text-muted">{ready ? 'Answers, bands and word counts are worked out by C++ code running in your browser.' : 'The C++ engine has not loaded, so the built-in TypeScript scoring is used.'}</div>
      </div>
    </div>
  )
}
