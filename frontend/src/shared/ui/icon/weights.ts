import type { IconWeight } from '@phosphor-icons/react'

/**
 * Icon weights, named by the job rather than by the stroke.
 *
 * Phosphor draws every glyph on a 256-unit grid, so a weight is a fixed
 * fraction of the rendered size: `regular` is 16/256 (1.5px at 24px) and `bold`
 * is 24/256 (2.25px). Those two numbers are exactly the optical weights text at
 * 400 and at 500–600 wants beside it, which is why this product needs no third
 * outline weight.
 *
 * `ACTIVE` is the fill variant. It is a state, not an emphasis: an icon switches
 * to it when the thing it marks is selected, applied or affirmed, and colour
 * changes with it so the state is never carried by shape alone.
 */
export const ICON_WEIGHT = {
  /** Beside body copy at 400. */
  BODY: 'regular',
  /** Beside a label at 500–600, and for icon-only controls, which stand alone. */
  LABEL: 'bold',
  /** Selected, applied, or affirmed. */
  ACTIVE: 'fill',
} as const satisfies Record<string, IconWeight>
