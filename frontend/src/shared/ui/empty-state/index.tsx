import type { ReactNode } from 'react'
import { observeArt } from '@/shared/ui/observe-art'
import beacon from './art/beacon.avif'
import boat from './art/boat.avif'
import book from './art/book.avif'
import flukes from './art/flukes.avif'
import message from './art/message.avif'
import spyglass from './art/spyglass.avif'

const illustrations = { beacon, boat, book, flukes, message, spyglass }
const sizes = {
  page: 'w-[clamp(8rem,26vw,13rem)]',
  panel: 'w-32',
  inline: 'w-20',
}

/** Each view requests just its own illustration. Text and actions carry the meaning. */
export function EmptyState({
  scene,
  size = 'panel',
  children,
}: {
  scene: keyof typeof illustrations
  size?: keyof typeof sizes
  children: ReactNode
}) {
  return (
    <div
      data-empty={scene}
      className="flex min-w-0 flex-col items-center gap-2 py-3 text-center text-sm text-muted-foreground [overflow-wrap:anywhere]"
    >
      <span ref={observeArt} data-art={scene} className={sizes[size]}>
        <img
          src={illustrations[scene]}
          width={504}
          height={407}
          decoding="async"
          loading={size === 'page' ? 'eager' : 'lazy'}
          fetchPriority={size === 'page' ? 'auto' : 'low'}
          className="w-full"
          alt=""
        />
        <span aria-hidden className="sea-light" />
      </span>
      {children}
    </div>
  )
}
