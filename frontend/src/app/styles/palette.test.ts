import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { luminance, readPalettes } from './palette'

const { light, dark } = readPalettes(fileURLToPath(new URL('../../../', import.meta.url)))

const pairs = [
  ['foreground', 'background'],
  ['card-foreground', 'card'],
  ['foreground', 'muted'],
  ['muted-foreground', 'background'],
  ['muted-foreground', 'card'],
  ['muted-foreground', 'muted'],
  ['primary-foreground', 'primary'],
  ['brand-foreground', 'brand'],
  ['brand-foreground', 'raised-primary-from'],
  ['brand-foreground', 'raised-primary-to'],
  ['muted-foreground', 'raised-face-from'],
  ['muted-foreground', 'raised-face-to'],
  ['muted-foreground', 'panel-face-from'],
  ['muted-foreground', 'panel-face-to'],
  ['muted-foreground', 'well-face'],
  ['primary', 'background'],
  ['primary', 'card'],
  ['primary', 'muted'],
  ['destructive', 'background'],
  ['destructive', 'card'],
  ['accent-foreground', 'accent'],
  ['ring', 'background'],
  ['ring', 'card'],
] as const

describe.each(Object.entries({ light, dark }))('Ocean colors in %s mode', (_, palette) => {
  it.each(pairs)('keeps %s legible on %s', (text, surface) => {
    const a = luminance(palette[text]!)
    const b = luminance(palette[surface]!)
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
    expect(ratio).toBeGreaterThanOrEqual(text === 'ring' ? 3 : 4.5)
  })

  it('uses in-gamut colors and keeps the card, well and page distinct', () => {
    for (const color of Object.values(palette)) expect(Number.isFinite(luminance(color))).toBe(true)
    expect(new Set([palette.card, palette.background, palette.muted]).size).toBe(3)
    expect(palette['border-strong']).not.toEqual(palette.border)
  })
})

it('keeps a blue action on both surfaces with contrasting ink', () => {
  expect(luminance(light.background!)).toBeGreaterThan(0.85)
  expect(luminance(light['panel-face-to']!)).toBeGreaterThan(luminance(light.background!))
  expect(luminance(light['well-face']!)).toBeLessThan(luminance(light.background!))
  expect(luminance(dark.background!)).toBeLessThan(0.05)
  for (const theme of [light, dark]) {
    const hue = Number(/^hsl\((\d+)/.exec(theme.brand!)?.[1])
    expect(hue).toBeGreaterThanOrEqual(200)
    expect(hue).toBeLessThanOrEqual(225)
  }
})
