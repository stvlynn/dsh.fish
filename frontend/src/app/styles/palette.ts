/** Test-only reader shared by the contrast suite and the social preview fixture. */
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

function sources(frontend: string) {
  const fromApp = createRequire(resolve(frontend, 'package.json'))
  const sunbeam = readFileSync(fromApp.resolve('@astrafoundry/design/tokens/sunbeam.css'), 'utf8')
  const registry = readFileSync(resolve(frontend, 'src/app/styles/app.css'), 'utf8')
  const base = block(registry, ':root')
  const overrides = block(registry, '@variant dark')
  return { sunbeam, registry, base, overrides }
}

function block(css: string, selector: string) {
  const start = css.indexOf(selector + ' {')
  if (start < 0) throw new Error(`Missing ${selector} token block`)
  const body = css.indexOf('{', start) + 1
  return css.slice(body, css.indexOf('}', body))
}

export function previewTokens(frontend: string) {
  const { sunbeam, base, overrides } = sources(frontend)
  return `${sunbeam}
:root { ${base} }
:root.dark { ${overrides} }`
}

export type Palette = Record<string, string>

/** Resolve the actual CSS aliases. Fail on broken or circular references. */
function palette(...blocks: string[]): Palette {
  const declarations = new Map<string, string>()
  for (const css of blocks) {
    for (const [, name, value] of css.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
      declarations.set(name!, value!.trim())
    }
  }
  function resolve(name: string, path: string[] = []): string {
    const raw = declarations.get(name)
    if (!raw || path.includes(name)) throw new Error(`Invalid token --${name}`)
    const alias = /^var\(--([\w-]+)\)$/.exec(raw)
    return alias ? resolve(alias[1]!, [...path, name]) : raw
  }
  const colors = [...declarations.keys()].filter((name) => name.startsWith('color-'))
  return Object.fromEntries(colors.map((name) => [name.slice(6), resolve(name)]))
}

export function readPalettes(frontend: string) {
  const { sunbeam, registry, base, overrides } = sources(frontend)
  const system = block(registry, ':root:not(.light)')
  const foundation = block(sunbeam, '.light')
  const mapping = block(registry, '@theme inline')
  return {
    light: palette(foundation, base, mapping),
    dark: palette(foundation, block(sunbeam, '.dark'), base, overrides, mapping),
    darkSystem: palette(foundation, base, system, overrides, mapping),
  }
}

/** The Sunbeam color scale uses CSS HSL in the sRGB gamut. */
export function luminance(color: string) {
  const match = /^hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)$/.exec(color)
  if (!match) throw new Error(`Expected an HSL token, got ${color}`)
  const h = Number(match[1])
  const s = Number(match[2]) / 100
  const l = Number(match[3]) / 100
  if (s > 1 || l > 1) throw new Error(`Out of gamut: ${color}`)
  function channel(offset: number) {
    const k = (offset + h / 30) % 12
    const v = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(0) + 0.7152 * channel(8) + 0.0722 * channel(4)
}
