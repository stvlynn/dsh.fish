import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { IconDefaults, type Icon, type IconWeight } from './index'

function drawing(glyph: Icon, weight: IconWeight): string {
  return renderToStaticMarkup(createElement(IconDefaults, null, createElement(glyph, { weight })))
}

// Read the rendered shapes, ignoring React's instance-specific mask IDs.
export function glyphPaths(glyph: Icon, weight: IconWeight = 'regular'): readonly string[] {
  return [...drawing(glyph, weight).matchAll(/<(?:path|circle|rect|line|polygon|polyline|ellipse)\b[^>]*>/g)]
    .map(([shape]) => shape.replaceAll(/sb-[^")]+/g, 'sb-mask'))
}

/** Match the selected drawing and its optical weight in server HTML. */
export function drawsGlyph(html: string, glyph: Icon, weight: IconWeight = 'regular'): boolean {
  const markup = drawing(glyph, weight)
  const name = markup.match(/data-sunbeam="[^"]+"/)?.[0]
  const width = markup.match(/stroke-width="[^"]+"/)?.[0]
  if (!name || !width) throw new Error('Missing Sunbeam drawing or stroke')
  return html.split(name).slice(1).some((entry) => entry.split('>')[1]?.includes(width))
}
