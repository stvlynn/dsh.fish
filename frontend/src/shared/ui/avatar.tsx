// Avatar surface from beui's conversation primitives (beui.dev/components/
// agents/message → MessageAvatar), lifted into a standalone primitive: the
// same round, clipped, muted-fill slot, with an image layer on top.

import { cn } from '@/shared/lib/utils'

export type AvatarSize = 'sm' | 'md' | 'lg'

export interface AvatarProps {
  /** Remote portrait. A missing or unreachable one falls back to initials. */
  src?: string | null
  /** The name the initials are derived from. */
  name: string
  size?: AvatarSize
  className?: string
}

const SIZE_CLASS: Record<AvatarSize, string> = {
  sm: 'size-7 text-[10px]',
  md: 'size-9 text-xs',
  lg: 'size-12 text-sm',
}

/** Up to two initials, so a long name still fits the circle. */
function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const letters = (words.length > 1 ? [words[0], words[words.length - 1]] : [words[0]])
    .map((word) => word?.[0] ?? '')
    .join('')
  return letters.toUpperCase()
}

// A cached image can finish before hydration. Keep initials visible on failure.
function showLoadedPortrait(image: HTMLImageElement | null) {
  if (image?.complete && image.naturalWidth > 0) image.style.visibility = 'visible'
}

export function Avatar({ src, name, size = 'md', className }: AvatarProps) {
  return (
    <span
      className={cn(
        'relative grid shrink-0 place-items-center overflow-hidden rounded-full material-well font-medium text-muted-foreground select-none',
        SIZE_CLASS[size],
        className,
      )}
    >
      <span aria-hidden>{initialsOf(name)}</span>
      {src ? (
        <img
          key={src}
          src={src}
          alt=""
          aria-hidden
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          ref={showLoadedPortrait}
          onLoad={(event) => showLoadedPortrait(event.currentTarget)}
          className="art-portrait invisible absolute inset-0 size-full object-cover"
        />
      ) : null}
    </span>
  )
}
