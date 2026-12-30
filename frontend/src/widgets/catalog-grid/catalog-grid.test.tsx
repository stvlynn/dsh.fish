import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { LocaleProvider, translate } from '@/shared/config/i18n'
import { IconDefaults, VerifiedIcon, WarningIcon } from '@/shared/ui/icon'
import { drawsGlyph } from '@/shared/ui/icon/icon.fixture'
import { kindIcon } from '@/entities/artifact/model/icons'
import type { Artifact } from '@/entities/artifact/model/types'
import { mockArtifact, mockCatalog } from '@/entities/artifact/model/artifact.fixture'
import { CatalogGrid } from './catalog-grid'

function render(artifacts: readonly Artifact[]): string {
  return renderToStaticMarkup(
    <MemoryRouter>
      <IconDefaults>
        <LocaleProvider locale="en">
          <CatalogGrid artifacts={artifacts} />
        </LocaleProvider>
      </IconDefaults>
    </MemoryRouter>,
  )
}

/** How many `<svg>` elements the markup contains. */
function glyphCount(html: string): number {
  return html.split('<svg').length - 1
}

describe('a catalog grid of mock rows', () => {
  const catalog = mockCatalog()

  it('marks every row with the glyph its own kind owns', () => {
    const html = render(catalog)
    expect(glyphCount(html)).toBeGreaterThanOrEqual(catalog.length)
    for (const artifact of catalog) {
      expect(html).toContain(artifact.displayName)
      expect(drawsGlyph(html, kindIcon(artifact.kind), 'bold'), artifact.kind).toBe(true)
    }
  })

  it('seals a verified row, filled rather than outlined', () => {
    const verified = render([mockArtifact({ verified: true })])
    expect(verified).toContain(translate('en', 'artifact.verified'))
    // Verification is an affirmed state, and one of the two places this palette
    // spends its single accent.
    expect(drawsGlyph(verified, VerifiedIcon, 'fill')).toBe(true)
    expect(drawsGlyph(verified, VerifiedIcon, 'regular')).toBe(false)

    expect(drawsGlyph(render([mockArtifact({ verified: false })]), VerifiedIcon, 'fill')).toBe(false)
  })

  it.each(['Mirror.', '  MIRROR。 ', 'dsh-mirror', 'bundle'])('hides a redundant summary %s', (summary) => {
    const html = render([mockArtifact({ id: 'dsh-mirror', kind: 'bundle', displayName: 'Mirror', summary })])
    expect(html).toContain('>Mirror</h3>')
    expect(html).not.toContain('>' + summary.trim() + '</p>')
    expect(html.match(/<a /g)).toHaveLength(1)
    expect(html).toContain('href="/a/dsh-mirror"')
  })

  it('preserves useful summaries that start with the display name', () => {
    const summary = 'Mirror syncs remote files.'
    expect(render([mockArtifact({ displayName: 'Mirror', summary })])).toContain('>' + summary + '</p>')
  })

  it('warns on a deprecated row', () => {
    const deprecated = render([mockArtifact({ deprecated: true })])
    expect(deprecated).toContain(translate('en', 'artifact.deprecated'))
    expect(drawsGlyph(deprecated, WarningIcon, 'bold')).toBe(true)
  })

  it('shows a stat only when the number behind it exists', () => {
    const starsOnly = render([mockArtifact({ stats: { stars: 12, downloads: 0, installs: 0 } })])
    const neither = render([mockArtifact({ stats: { stars: 0, downloads: 0, installs: 0 } })])

    // A dead `0 star` on every row would add noise to serve nothing, so the
    // marks must disappear with their numbers.
    expect(glyphCount(starsOnly)).toBeGreaterThan(glyphCount(neither))
  })

  it('never draws a glyph a screen reader would announce', () => {
    const html = render(catalog)
    expect(html).not.toContain('<title>')
    expect(glyphCount(html)).toBe(html.split('aria-hidden="true"').length - 1)
  })
})

describe('an empty catalog grid', () => {
  it('serves the search illustration only with empty results', () => {
    const html = render([])
    expect(html).toContain(translate('en', 'browse.empty'))
    expect(html).toContain('data-empty="spyglass"')
    expect(html).toContain('alt=""')
    expect(glyphCount(html)).toBe(2)
    expect(render(mockCatalog())).not.toContain('data-empty=')
  })

  it('offers both ways forward as reachable targets', () => {
    const html = render([])
    expect(html).toContain(translate('en', 'browse.clearFilters'))
    expect(html).toContain(translate('en', 'nav.submit'))
    // 44px of thumb, not a line of text.
    expect(html).toContain('min-h-11')
  })
})
