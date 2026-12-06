import { Trash2 } from 'lucide-react'
import { useStore } from '../../lib/store'
import ChatPanel from './ChatPanel'

export default function Tutor() {
  const { progress, update } = useStore()
  return (
    <div className="mx-auto max-w-3xl h-[calc(100dvh-5.5rem)] md:h-dvh flex flex-col px-0 sm:px-6 sm:py-6">
      <div className="flex items-center justify-between px-4 sm:px-0 py-3 sm:pb-4 shrink-0">
        <div>
          <h1 className="display text-2xl sm:text-3xl font-extrabold">Tutor</h1>
          <p className="text-sm text-muted">English, O‘zbekcha or Русский.</p>
        </div>
        {!!progress.chat.length && (
          <button className="btn-ghost min-h-10 text-sm" onClick={() => update((p) => ({ ...p, chat: [] }))}>
            <Trash2 className="size-4" /> New chat
          </button>
        )}
      </div>
      <div className="flex-1 min-h-0 sm:panel overflow-hidden flex flex-col bg-surface">
        <ChatPanel
          messages={progress.chat}
          setMessages={(m) => update((p) => ({ ...p, chat: m }))}
          suggestions={['How do I tell FALSE from NOT GIVEN?', 'Give me a study plan for band 7', 'Check this sentence for errors', 'Matching headings strategy']}
        />
      </div>
    </div>
  )
}
