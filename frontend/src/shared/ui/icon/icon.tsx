import { IconProvider, type IconProps as SunbeamProps, type SunbeamIcon } from '@astrafoundry/icons/runtime'
import { useEffect, useState, type ReactNode } from 'react'

export const ICON_WEIGHT = { BODY: 'regular', LABEL: 'bold', ACTIVE: 'fill' } as const
export type IconWeight = typeof ICON_WEIGHT[keyof typeof ICON_WEIGHT]
export type IconProps = SunbeamProps & { weight?: IconWeight }
export type Icon = React.ComponentType<IconProps>

// Nominal stroke on Sunbeam's 16-unit grid. The renderer applies optical
// corrections for each drawing, including its secondary strokes and masks.
const stroke = { regular: 1.15, bold: 1.32, fill: 1.5 } as const

export function glyph(Drawing: SunbeamIcon): Icon {
  return function Glyph({ weight = ICON_WEIGHT.BODY, ...props }: IconProps) {
    return <Drawing strokeWidth={stroke[weight]} {...props} />
  }
}

// SSR includes every drawing. Defer the shared timelines to React's client
// style registry so each HTML document can omit the motion stylesheets.
export function IconDefaults({ children }: { children: ReactNode }) {
  const [animated, setAnimated] = useState(false)
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: no-preference)')
    const sync = () => setAnimated(preference.matches)
    sync()
    preference.addEventListener('change', sync)
    return () => preference.removeEventListener('change', sync)
  }, [])
  return <IconProvider size="1em" animated={animated}>{children}</IconProvider>
}
