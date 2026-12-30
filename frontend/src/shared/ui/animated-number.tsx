import { useEffect, useRef } from 'react'
import { compactNumber } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'

/**
 * Render counts as text on the server and on first paint. The exact value
 * survives compact formatting for readers that consume the HTML directly.
 * Only animate an actual change to the visible number, never a new card.
 */
export function AnimatedNumber({
  value,
  className,
}: {
  value: number
  className?: string
}) {
  const label = compactNumber(value)
  const previous = useRef(label)
  const counter = useRef<HTMLDataElement>(null)

  useEffect(() => {
    if (previous.current === label) return
    previous.current = label
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const animation = counter.current?.animate(
      [{ opacity: 0.5, transform: 'translateY(0.15em)' }, { opacity: 1, transform: 'none' }],
      { duration: 180, easing: 'ease-out' },
    )
    return () => animation?.cancel()
  }, [label])

  return (
    <data ref={counter} value={value} className={cn('inline-block tabular-nums', className)}>
      {label}
    </data>
  )
}
