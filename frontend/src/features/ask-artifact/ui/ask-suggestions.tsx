import { useMemo, useState } from 'react'
import { useT } from '@/shared/config/i18n'
import { cn } from '@/shared/lib/utils'
import { ShuffleIcon } from '@/shared/ui/icon'
import { pickSuggestedQuestions } from '../lib/suggested-questions'

/**
 * Openers for a reader who has not asked anything yet.
 *
 * A blank composer is the hardest part of a Q&A surface: the reader has to
 * guess both what the thing knows and how to phrase it. Three concrete
 * questions answer both at once, and shuffling replaces them rather than
 * listing all twelve — a wall of questions is a second reading task, not help.
 *
 * Show the first set immediately. Only shuffling animates the new choices.
 */
export function AskSuggestions({
  seed,
  onAsk,
  className,
}: {
  seed: string
  onAsk: (question: string) => void
  className?: string
}) {
  const t = useT()
  const [round, setRound] = useState(0)
  const keys = useMemo(() => pickSuggestedQuestions(`${seed}:${round}`), [seed, round])

  return (
    <section className={cn('material-panel rounded-continuous-xl min-w-0 [@media(scripting:none)]:hidden', className)}>
      <div className="flex items-center gap-2 px-4 pt-2.5">
        <h2 className="material-text me-auto text-sm font-semibold">{t('ask.suggested.title')}</h2>
        <button
          type="button"
          aria-label={t('ask.suggested.shuffle')}
          onClick={() => setRound((current) => current + 1)}
          className="press hit-area material-face -me-1 grid size-8 shrink-0 place-items-center rounded-lg"
        >
          <ShuffleIcon className="size-4" weight="bold" />
        </button>
      </div>

      <ul key={round} className="px-1.5 pb-1.5 pt-1.5">
        {keys.map((key, index) => {
          const question = t(key)
          return (
            <li
              key={key}
              className={round ? 'motion-safe:animate-[settle_180ms_ease-out_backwards]' : undefined}
              style={round ? { animationDelay: `${index * 40}ms` } : undefined}
            >
              <button
                type="button"
                onClick={() => onAsk(question)}
                className="press min-h-10 w-full rounded-lg px-2.5 py-1.5 text-start text-sm text-foreground hover:bg-muted"
              >
                {question}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
