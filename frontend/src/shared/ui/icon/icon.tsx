import type { Icon, IconProps, IconWeight } from '@phosphor-icons/react'
import IconBase from '@phosphor-icons/react/dist/lib/IconBase'
import { IconContext } from '@phosphor-icons/react/dist/lib/context'
import { ICON_WEIGHT } from './weights'
import type { ReactNode } from 'react'

export { IconBase }
export type { Icon, IconProps, IconWeight }

export { ICON_WEIGHT }

/**
 * Document-wide icon defaults.
 *
 * `1em` ties an icon to the cap height of whatever text it sits in, so an icon
 * dropped into a heading or a caption is already the right size; a `size-*`
 * class still wins where a control needs an exact box. `currentColor` is
 * Phosphor's own default and is restated here because it is the rule the whole
 * system depends on: one glyph, recoloured by CSS for hover, active and
 * disabled, never a second asset per state.
 *
 * `aria-hidden` is a default and not a per-call-site duty. Every mark in this
 * product accompanies a visible label, or an `aria-label` on the control it sits
 * inside, so announcing the glyph as well would read the same thing twice; making
 * that the default is what stops the one call site that forgets from being the
 * one that regresses. A caller that ever does need an announced icon overrides
 * both `aria-hidden` and `alt`, which Phosphor renders as a `<title>`.
 */
export function IconDefaults({ children }: { children: ReactNode }) {
  return (
    <IconContext.Provider
      value={{
        size: '1em',
        weight: ICON_WEIGHT.BODY,
        color: 'currentColor',
        'aria-hidden': true,
      }}
    >
      {children}
    </IconContext.Provider>
  )
}
