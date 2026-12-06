import { Link } from 'react-router'
import { RotateCcw, Bookmark } from 'lucide-react'
import { useBank } from '../../lib/bank'
import { useStore } from '../../lib/store'
import { TYPE_LABEL } from '../../lib/ielts'
import { PageHeader } from '../AppShell'
import type { Question } from '../../lib/types'

export default function Mistakes() {
  const bank = useBank()
  const { progress } = useStore()
  const wrong = (bank || []).filter((q) => progress.answers[q.id] && !progress.answers[q.id].correct)
  const saved = (bank || []).filter((q) => progress.saved.includes(q.id))
  const byType = wrong.reduce<Record<string, Question[]>>((acc, q) => ((acc[q.type] ||= []).push(q), acc), {})

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-5 sm:py-8">
      <PageHeader
        title="Mistakes & saved"
        sub="Your mistakes are your shortest path to a higher band."
        right={wrong.length ? <Link to="/app/practice/run?filter=incorrect" className="btn-primary shrink-0"><RotateCcw className="size-4" /> Retry my mistakes</Link> : undefined}
      />
      {!wrong.length && (
        <div className="panel p-8 text-center">
          <p className="display text-xl font-bold">No mistakes yet</p>
          <p className="text-muted mt-1">Wrong answers will appear here so you can retry them.</p>
          <Link to="/app/practice" className="btn-primary mt-5">Start practising</Link>
        </div>
      )}
      <div className="grid gap-5">
        {Object.entries(byType).map(([t, qs]) => (
          <section key={t}>
            <h2 className="font-bold mb-2">{TYPE_LABEL[t as Question['type']]} <span className="text-muted font-semibold">· {qs.length}</span></h2>
            <div className="grid gap-2">
              {qs.map((q) => (
                <div key={q.id} className="panel p-4">
                  <div className="text-xs text-muted">{q.title}</div>
                  <div className="font-semibold mt-1">{q.prompt}</div>
                  <div className="text-sm mt-2">
                    <span className="text-bad">You: {progress.answers[q.id].answer || '–'}</span>
                    <span className="text-muted"> · </span>
                    <span className="text-good">Answer: {q.answer[0]}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
        {!!saved.length && (
          <section>
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-bold flex items-center gap-2"><Bookmark className="size-4 text-brand" /> Saved · {saved.length}</h2>
              <Link to="/app/practice/run?filter=saved" className="text-brand font-semibold text-sm">Practise saved</Link>
            </div>
            <div className="grid gap-2">
              {saved.map((q) => (
                <div key={q.id} className="panel p-4">
                  <div className="text-xs text-muted">{TYPE_LABEL[q.type]} · {q.title}</div>
                  <div className="font-semibold mt-1">{q.prompt}</div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
