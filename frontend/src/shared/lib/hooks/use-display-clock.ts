import { useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import {
  HIDDEN_DRAIN_MS,
  MAX_PENDING_GRAPHENES,
  MAX_EMIT_PER_FRAME,
  segmentGraphemes,
  tickDisplayClock,
} from '@/shared/lib/stream-display-clock'

/**
 * One frame owner per stream. Enqueue never restarts a scheduled frame.
 * Store only pending grapheme widths and use a UTF-16 offset into the source
 * so painting one more token never joins the entire rendered prefix again.
 */
export function createDisplayQueue(paint: (offset: number) => void) {
  let source = ''
  let offset = 0
  let pending: number[] = []
  let cursor = 0
  let budget = 0
  let frame: number | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let last = 0

  function cancel() {
    if (frame !== undefined) cancelAnimationFrame(frame)
    if (timer !== undefined) clearTimeout(timer)
    frame = timer = undefined
  }

  function flush() {
    cancel()
    pending = []
    cursor = budget = 0
    offset = source.length
    paint(offset)
  }

  function step(now: number) {
    frame = undefined
    const next = tickDisplayClock(
      { received: pending.length, rendered: cursor, budget },
      (now - last) / 1000,
    )
    last = now
    budget = next.budget
    if (next.rendered === pending.length) return flush()
    if (next.rendered > cursor) {
      while (cursor < next.rendered) offset += pending[cursor++]!
      paint(offset)
      if (cursor >= MAX_EMIT_PER_FRAME) {
        pending = pending.slice(cursor)
        cursor = 0
      }
    }
    frame = requestAnimationFrame(step)
  }

  function enqueue(value: string, snap = false) {
    const previous = source
    source = value
    if (snap || !value.startsWith(previous)) return flush()
    if (value === previous) return
    if (document.hidden) {
      // Do not segment text that will never be animated.
      timer ??= setTimeout(flush, HIDDEN_DRAIN_MS)
      return
    }
    for (const part of segmentGraphemes(value.slice(previous.length))) {
      pending.push(part.length)
      if (pending.length - cursor > MAX_PENDING_GRAPHENES) return flush()
    }
    if (frame === undefined) {
      last = performance.now()
      frame = requestAnimationFrame(step)
    }
  }

  function visibilityChanged() {
    if (timer !== undefined || frame !== undefined) flush()
  }

  document.addEventListener('visibilitychange', visibilityChanged)
  return {
    enqueue,
    dispose() {
      cancel()
      document.removeEventListener('visibilitychange', visibilityChanged)
    },
  }
}

export function useDisplayClock(
  source: string,
  { flush = false, resetKey }: { flush?: boolean; resetKey?: string } = {},
): string {
  const reduce = useReducedMotion()
  const immediate = flush || Boolean(reduce)
  const queue = useRef<ReturnType<typeof createDisplayQueue> | null>(null)
  const first = useRef(true)
  const [offset, setOffset] = useState(source.length)

  useLayoutEffect(() => {
    if (immediate) return
    const clock = createDisplayQueue(setOffset)
    first.current = true
    queue.current = clock
    return () => {
      clock.dispose()
      queue.current = null
    }
  }, [immediate, resetKey])

  useLayoutEffect(() => {
    // Restoring an open conversation must not replay already visible text.
    queue.current?.enqueue(source, first.current)
    first.current = false
  }, [source, immediate, resetKey])

  return immediate ? source : source.slice(0, offset)
}
