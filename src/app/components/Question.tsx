import { Check, X } from 'lucide-react'
import { isCorrect, TYPE_LABEL, wordCount } from '../../lib/ielts'
import type { Question } from '../../lib/types'

export function choicesFor(q: Question): { value: string; label: string }[] | null {
  if (q.type === 'tfng') return ['TRUE', 'FALSE', 'NOT GIVEN'].map((v) => ({ value: v, label: v }))
  if (q.type === 'ynng') return ['YES', 'NO', 'NOT GIVEN'].map((v) => ({ value: v, label: v }))
  if (q.options) return q.options.map((o) => ({ value: o.trim().split(/\s+/)[0], label: o }))
  return null
}

/** Passage with optional evidence highlight. */
export function Passage({ q, showEvidence, size = 16 }: { q: Question; showEvidence: boolean; size?: number }) {
  const i = showEvidence ? q.passage.indexOf(q.evidence) : -1
  return (
    <article style={{ fontSize: size }} className="leading-[1.75]">
      <h2 className="display text-xl font-bold mb-3">{q.title}</h2>
      {i < 0 ? (
        <p>{q.passage}</p>
      ) : (
        <p>
          {q.passage.slice(0, i)}
          <mark className="evidence" id="evidence">{q.evidence}</mark>
          {q.passage.slice(i + q.evidence.length)}
        </p>
      )}
    </article>
  )
}

interface Props {
  q: Question
  value: string
  onChange: (v: string) => void
  submitted: boolean
  size?: number
}

export function QuestionBody({ q, value, onChange, submitted, size = 16 }: Props) {
  const choices = choicesFor(q)
  const correct = submitted && isCorrect(q, value)
  return (
    <div style={{ fontSize: size }}>
      <div className="chip bg-brand-soft text-brand mb-3">{TYPE_LABEL[q.type]}</div>
      <p className="text-muted text-[0.9em] italic mb-2">{q.instructions}</p>
      <p className="font-semibold leading-relaxed mb-4">{q.prompt}</p>
      {choices ? (
        <div className="grid gap-2" role="radiogroup" aria-label="Answer options">
          {choices.map((c) => {
            const picked = value === c.value
            const isKey = submitted && q.answer.includes(c.value)
            const wrongPick = submitted && picked && !isKey
            return (
              <button
                key={c.value}
                role="radio"
                aria-checked={picked}
                disabled={submitted}
                onClick={() => onChange(c.value)}
                className={`text-left rounded-xl border px-3.5 py-3 min-h-12 transition flex items-center gap-3 ${
                  isKey
                    ? 'border-good bg-good-soft'
                    : wrongPick
                      ? 'border-bad bg-bad-soft'
                      : picked
                        ? 'border-ultraviolet bg-brand-soft ring-2 ring-ultraviolet/25'
                        : 'border-line bg-surface hover:border-ultraviolet/50'
                }`}
              >
                <span className="flex-1">{c.label}</span>
                {isKey && <Check className="size-5 text-good shrink-0" aria-label="correct answer" />}
                {wrongPick && <X className="size-5 text-bad shrink-0" aria-label="your answer" />}
              </button>
            )
          })}
        </div>
      ) : (
        <div>
          <input
            className={`input ${submitted ? (correct ? 'border-good bg-good-soft' : 'border-bad bg-bad-soft') : ''}`}
            value={value}
            disabled={submitted}
            placeholder="Type your answer"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            onChange={(e) => onChange(e.target.value)}
            aria-label="Your answer"
          />
          {q.wordLimit && (
            <p className={`text-xs mt-1.5 ${wordCount(value) > q.wordLimit ? 'text-bad font-semibold' : 'text-muted'}`}>
              {wordCount(value)} / {q.wordLimit} word{q.wordLimit > 1 ? 's' : ''} max
            </p>
          )}
        </div>
      )}
    </div>
  )
}

export function Feedback({ q, value }: { q: Question; value: string }) {
  const ok = isCorrect(q, value)
  return (
    <div className={`rounded-2xl border p-4 ${ok ? 'border-good/40 bg-good-soft' : 'border-bad/40 bg-bad-soft'}`} role="status">
      <div className={`flex items-center gap-2 font-bold ${ok ? 'text-good' : 'text-bad'}`}>
        {ok ? <Check className="size-5" /> : <X className="size-5" />}
        {ok ? 'Correct' : 'Not quite'}
        {!ok && <span className="text-ink font-semibold">· Answer: {q.answer[0]}</span>}
      </div>
      <p className="mt-2 leading-relaxed">{q.explanation}</p>
      <p className="mt-2 text-sm text-muted">
        Evidence: <mark className="evidence">“{q.evidence}”</mark>
      </p>
    </div>
  )
}
