import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AnimatedNumber } from './animated-number'

describe('catalog counts in the server document', () => {
  it.each([
    [0, '0'],
    [42, '42'],
    [1234, '1.2k'],
    [42123, '42k'],
    [2500000, '2.5M'],
  ] as const)('keeps %i available alongside the compact label %s', (value, label) => {
    const html = renderToStaticMarkup(<AnimatedNumber value={value} />)
    expect(html).toContain(`<data value="${value}"`)
    expect(html).toContain('tabular-nums')
    expect(html).toContain(`>${label}</data>`)
    expect(html).not.toContain('<template')
  })
})
