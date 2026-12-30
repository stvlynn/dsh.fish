import { useEffect, useRef, type ReactNode } from 'react'

/** Animate only a change, never the server-rendered glyph. */
export function IconSwap({
  swapKey, children, className,
}: {
  swapKey: string
  children: ReactNode
  className?: string
}) {
  const element = useRef<HTMLSpanElement>(null)
  const previous = useRef(swapKey)
  useEffect(() => {
    if (previous.current === swapKey) return
    previous.current = swapKey
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const animation = element.current?.animate(
      [{ opacity: 0.45, transform: 'scale(.78)' }, { opacity: 1, transform: 'none' }],
      { duration: 145, easing: 'ease-out' },
    )
    return () => animation?.cancel()
  }, [swapKey])
  return <span ref={element} className={className ?? 'grid place-items-center'}>{children}</span>
}
