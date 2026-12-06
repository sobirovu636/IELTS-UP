import { useNavigate } from 'react-router'
import { Bot } from 'lucide-react'
import { UpMark } from '../components/Gauge'

export default function Soon({ title, text }: { title: string; text: string }) {
  const nav = useNavigate()
  return (
    <div className="mx-auto max-w-lg px-5 py-16 text-center">
      <UpMark size={64} className="mx-auto" />
      <span className="chip bg-zest text-plum mt-6">Opening soon</span>
      <h1 className="display text-3xl font-extrabold mt-3">{title}</h1>
      <p className="text-muted mt-2">{text}</p>
      <button className="btn-primary mt-8" onClick={() => nav('/app/tutor')}>
        <Bot className="size-4" /> Practise with IELTS Up
      </button>
    </div>
  )
}
