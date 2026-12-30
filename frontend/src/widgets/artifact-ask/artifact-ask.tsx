import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  Suspense,
  useState,
  useRef,
  type ReactNode,
} from 'react'
import type { ArtifactDetail } from '@/entities/artifact/model/types'
import { AskArtifactPanel, AskArtifactSheet, AskSuggestions, createAskThread } from '@/features/ask-artifact'
import { useT } from '@/shared/config/i18n'
import { AskIcon, AskPanelOpenIcon } from '@/shared/ui/icon'
import { IconSwap } from '@/shared/ui/icon-swap'

const LG_QUERY = '(min-width: 64rem)'

interface AskControls {
  desktop: boolean
  open: boolean
  toggle: () => void
  suggest: (question: string) => void
}

const AskChannel = createContext<AskControls | undefined>(undefined)

export function ArtifactAsk({
  artifactId,
  ask,
  children,
}: {
  artifactId: string
  ask: ArtifactDetail['ask']
  children: ReactNode
}) {
  if (!ask.available) return children
  return <AskLayout key={artifactId} artifactId={artifactId}>{children}</AskLayout>
}

function AskLayout({ artifactId, children }: { artifactId: string; children: ReactNode }) {
  const t = useT()
  // Defer the sheet and gesture code until first use. Keep it for the exit animation.
  const [expanded, setOpen] = useState<boolean>()
  const open = expanded === true
  const desktop = useMinWidthLg()
  const opener = useRef<HTMLElement | null>(null)
  const [thread] = useState(() => createAskThread(artifactId))

  // The thread survives viewport switches and closing the panel. Changing
  // plugins tears down the keyed layout and aborts its in-flight request.
  useEffect(() => thread.stop, [thread])

  const changeOpen = useCallback((next: boolean) => {
    if (next) {
      opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    } else {
      opener.current?.focus({ preventScroll: true })
      opener.current = null
    }
    setOpen(next)
  }, [])

  useEffect(() => {
    if (!open || !desktop) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing || event.defaultPrevented) return
      if (document.querySelector('dialog[open], :popover-open')) return
      event.preventDefault()
      changeOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, desktop, changeOpen])

  const controls = {
    desktop,
    open,
    toggle: () => changeOpen(!open),
    suggest: (question: string) => {
      if (!open) changeOpen(true)
      thread.suggest(question)
    },
  }

  const loading = <p role="status" className="text-sm text-muted-foreground">{t('ask.thinking')}</p>
  return (
    <AskChannel.Provider value={controls}>
      <div className="lg:flex lg:items-start" data-ask-layout={desktop ? 'column' : 'sheet'}>
        <div className="min-w-0 flex-1">{children}</div>
        <aside
          id="ask-panel"
          aria-hidden={!desktop || !open}
          aria-label={t('ask.title')}
          className="material-panel rounded-continuous-xl sticky top-20 me-4 mt-4 hidden h-[calc(100dvh-6rem)] min-w-0 w-[clamp(20rem,28vw,24rem)] shrink-0 flex-col lg:aria-[hidden=false]:flex"
        >
          {desktop && open && (
            <>
              <header className="material-groove-b flex shrink-0 items-center justify-between gap-2 px-4 py-2">
                <h2 className="material-text text-sm font-semibold">{t('ask.title')}</h2>
                <button
                  type="button"
                  autoFocus
                  className="press hit-area material-face grid size-8 shrink-0 place-items-center rounded-lg"
                  aria-label={t('ask.collapse')}
                  onClick={controls.toggle}
                >
                  <AskPanelOpenIcon className="size-4" weight="bold" />
                </button>
              </header>
              <Suspense fallback={loading}>
                <AskArtifactPanel thread={thread} className="flex min-h-0 flex-1 flex-col p-3" />
              </Suspense>
            </>
          )}
        </aside>

        {!desktop && expanded !== undefined && (
          <Suspense fallback={open ? loading : null}>
            <AskArtifactSheet open={open} onOpenChange={changeOpen} thread={thread} />
          </Suspense>
        )}
      </div>
    </AskChannel.Provider>
  )
}

/** Keep the launcher in the breadcrumb row so it never covers article text. */
export function ArtifactAskToggle() {
  const controls = useContext(AskChannel)
  const t = useT()
  if (!controls) return null
  const { desktop, open, toggle } = controls
  const label = t(open ? 'ask.collapse' : 'ask.open')
  return (
    <button
      type="button"
      className="press material-face inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-full px-3 text-sm font-medium [@media(scripting:none)]:hidden"
      aria-expanded={open}
      aria-controls={desktop ? 'ask-panel' : undefined}
      aria-haspopup={desktop ? undefined : 'dialog'}
      aria-label={label}
      onClick={toggle}
    >
      <IconSwap swapKey={open ? 'open' : 'closed'}>
        {open ? <AskPanelOpenIcon className="size-4" weight="bold" /> : <AskIcon className="size-4" weight="bold" />}
      </IconSwap>
      <span className="hidden @[32rem]/detail:inline">{label}</span>
    </button>
  )
}

export function ArtifactAskSuggestions({
  artifactId,
  className,
}: {
  artifactId: string
  className?: string
}) {
  const controls = useContext(AskChannel)
  if (!controls) return null
  return <AskSuggestions seed={artifactId} onAsk={controls.suggest} className={className} />
}

function useMinWidthLg(): boolean {
  const [matches, setMatches] = useState(false)

  useEffect(() => {
    const media = window.matchMedia(LG_QUERY)
    const sync = () => setMatches(media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  return matches
}
