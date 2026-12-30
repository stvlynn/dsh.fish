// The deck uses the beUI hover, tap and dismissal hooks. An invitation is
// always an anchor and its independent dismiss control remains a button.
import { useCallback, useRef, useState, type ReactNode } from 'react'
import { useDismiss } from '@/shared/lib/hooks/use-dismiss'
import { useHoverGesture } from '@/shared/lib/hooks/use-hover-gesture'
import { useTapGesture } from '@/shared/lib/hooks/use-tap-gesture'
import { cn } from '@/shared/lib/utils'
import { CloseIcon } from '@/shared/ui/icon'

/** Where the action takes the reader. `external` opens it in a new tab. */
export interface ToastAction {
  label: string
  href: string
  external: boolean
}

export interface ToastItem<Id extends string = string> {
  id: Id
  /** The mark that identifies the destination, in the leading slot. */
  icon: ReactNode
  title: string
  action: ToastAction
}

export interface ToastStackProps<Id extends string = string> {
  /** Front toast first — it is the one the collapsed deck shows in full. */
  toasts: readonly ToastItem<Id>[]
  /** The close control or a swipe. The toast should leave the list. */
  onDismiss: (id: Id) => void
  /**
   * The action link was activated.
   *
   * Separate from `onDismiss` on purpose: removing the anchor while the
   * browser is still dispatching its click cancels the navigation, so a
   * caller that wants to retire an acted-on toast records it here and lets it
   * disappear on the next visit instead.
   */
  onAction: (id: Id) => void
  /** Accessible name of the live region, and of every dismiss control. */
  labels: { region: string; dismiss: string }
  /**
   * Seconds between one toast's entrance and the next.
   *
   * A short cascade reads as a stack arriving rather than a block appearing.
   */
  stagger?: number
  className?: string
}

/** Rightward pointer travel, in px, that dismisses on release. */
const SWIPE_DISTANCE = 72

/**
 * Rightward flick speed, in px/s, that dismisses regardless of distance.
 *
 * Sonner's threshold. Demanding the full distance makes a quick flick feel
 * ignored, which is the one thing a swipe must never do.
 */
const SWIPE_VELOCITY = 110

/** How much of each toast behind the front one sticks out of the deck, in px. */
const PEEK = 16

/** Each row behind the front one is this much smaller than the row over it. */
const SCALE_STEP = 0.05

export function ToastStack<Id extends string>({
  toasts,
  onDismiss,
  onAction,
  labels,
  stagger = 0.07,
  className,
}: ToastStackProps<Id>) {
  const rootRef = useRef<HTMLOListElement>(null)
  const hasFocus = useRef(false)
  const hover = useHoverGesture()
  // What the last gesture on the stack was, and whether it was already
  // expanded when that gesture started. A click reports neither.
  const tap = useTapGesture<boolean>()
  const [expanded, setExpanded] = useState(false)
  // Set by the tap that expands the stack, and the reason the outside-tap
  // dismisser exists at all — a hovering pointer has its own way out.
  const [tapExpanded, setTapExpanded] = useState(false)

  const collapse = useCallback(() => {
    setTapExpanded(false)
    setExpanded(false)
  }, [])

  // A pointer leaving the stack is what collapses it, and a finger never
  // leaves: the tap that lands somewhere else stands in for it.
  useDismiss(tapExpanded && expanded, collapse, rootRef)

  return (
    // The grid is what stacks the deck: collapsed, every row claims the same
    // cell and the offsets below decide what peeks out. Open from the bottom
    // so the front card stays under the pointer throughout the first click.
    <ol
      ref={rootRef}
      aria-label={labels.region}
      aria-live="polite"
      // A tap reports as a hover on its way past — enter, leave, then click —
      // so an unfiltered hover path expands, collapses and expands again in
      // the space of one tap, springs and all. The tap has its own route
      // through the click handler.
      onPointerEnter={(event) => {
        if (hover.enter(event)) setExpanded(true)
      }}
      onPointerLeave={(event) => {
        if (hover.leave(event) && !hasFocus.current) collapse()
      }}
      onPointerDown={(event) => tap.start(event, expanded)}
      // The platform can take the gesture away mid-press — a scroll, a system
      // swipe — and no click follows it.
      onPointerCancel={tap.drop}
      onClick={(event) => {
        const gesture = tap.take()
        // A link or a control answers its own click; the stack only reads
        // taps that land on the deck itself.
        if ((event.target as Element).closest('a, button')) return
        // Read from where the gesture started, not from now: a browser that
        // focuses the stack on contact expands it mid-tap, and the first tap
        // would then collapse the deck it was meant to open.
        const wasExpanded = gesture ? gesture.state : expanded
        if (!wasExpanded) {
          setExpanded(true)
          if (gesture && gesture.pointerType !== 'mouse') setTapExpanded(true)
          return
        }
        collapse()
      }}
      onFocus={() => {
        hasFocus.current = true
        setExpanded(true)
      }}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return
        hasFocus.current = false
        collapse()
      }}
      onKeyDown={(event) => {
        // A key press is the start of a keyboard activation, never part of a
        // tap: whatever a taken-away gesture left behind must not be read as
        // one.
        tap.drop()
        if (event.key !== 'Escape') return
        event.preventDefault()
        const front = event.currentTarget.firstElementChild
        if (front && !front.contains(event.target as Node)) {
          const control = event.target instanceof HTMLButtonElement ? 'button' : 'a'
          front.querySelector<HTMLElement>(control)?.focus({ preventScroll: true })
        }
        collapse()
      }}
      className={cn(
        'community-deck fixed right-3 bottom-[max(.75rem,env(safe-area-inset-bottom))] z-30 grid w-[calc(100%-1.5rem)] max-w-sm items-end gap-2 sm:right-4',
        expanded && 'max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain',
        className,
      )}
    >
        {toasts.map((toast, index) => (
          <ToastRow
            key={toast.id}
            toast={toast}
            index={index}
            count={toasts.length}
            expanded={expanded}
            delay={index * stagger}
            dismissLabel={labels.dismiss}
            onDismiss={() => onDismiss(toast.id)}
            onAction={() => onAction(toast.id)}
          />
        ))}
    </ol>
  )
}

function ToastRow<Id extends string>({
  toast,
  index,
  count,
  expanded,
  delay,
  dismissLabel,
  onDismiss,
  onAction,
}: {
  toast: ToastItem<Id>
  index: number
  count: number
  expanded: boolean
  delay: number
  dismissLabel: string
  onDismiss: () => void
  onAction: () => void
}) {
  const { action } = toast

  const start = useRef<{ x: number; time: number; id: number } | null>(null)
  return (
    <li
      className={cn('col-start-1 min-w-0', !expanded && index > 0 && 'pointer-events-none')}
      style={{ zIndex: count - index, gridRow: expanded ? count - index : 1 }}
    >
      <div
        className="origin-bottom motion-safe:transition-transform"
        style={{ transform: expanded ? undefined : `translateY(${-index * PEEK}px) scale(${1 - index * SCALE_STEP})` }}
      >
        <div
          className="community-card flex touch-pan-y items-center gap-2 rounded-2xl border border-border bg-card p-2.5 shadow-lg sm:gap-3 sm:p-3"
          style={{ animationDelay: delay + 's' }}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest('a, button')) return
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
            event.currentTarget.setPointerCapture(event.pointerId)
            start.current = { x: event.clientX, time: event.timeStamp, id: event.pointerId }
          }}
          onPointerMove={(event) => {
            const initial = start.current
            if (!initial || initial.id !== event.pointerId) return
            event.currentTarget.style.translate = Math.max(0, event.clientX - initial.x) * 0.6 + 'px'
          }}
          onPointerUp={(event) => {
            const initial = start.current
            if (!initial || initial.id !== event.pointerId) return
            const distance = event.clientX - initial.x
            const elapsed = Math.max(1, event.timeStamp - initial.time)
            if (distance >= SWIPE_DISTANCE || (distance > 16 && distance * 1000 / elapsed > SWIPE_VELOCITY)) {
              onDismiss()
            }
          }}
          onLostPointerCapture={(event) => {
            start.current = null
            event.currentTarget.style.translate = ''
          }}
        >
          <span className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-muted-foreground">
            {toast.icon}
          </span>

          {/* Balanced, not pretty: one or two lines, so evening the lines
              out beats protecting a last-line orphan. */}
          <p className="min-w-0 flex-1 text-balance max-[350px]:sr-only text-sm font-medium leading-5 text-foreground">
            {toast.title}
          </p>

          <a
            href={action.href}
            {...(action.external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
            onClick={onAction}
            className="press inline-flex min-h-8 min-w-0 max-w-[52%] items-center justify-center max-[350px]:ml-auto rounded-full bg-primary/[0.06] px-3 text-xs font-medium text-center text-foreground transition-colors hover:bg-primary/[0.1]"
          >
            {action.label}
          </a>

          <button
            type="button"
            onClick={onDismiss}
            aria-label={dismissLabel}
            className="press hit-area grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <CloseIcon className="size-3.5" weight="bold" />
          </button>
        </div>
      </div>
    </li>
  )
}
