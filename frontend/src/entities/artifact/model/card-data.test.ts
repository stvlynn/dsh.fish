import { expect, it } from 'vitest'
import { mockArtifact } from './artifact.fixture'
import { cardPage } from './card-data'

it('preserves listing order and totals without serializing API-only fields', () => {
  const items = [mockArtifact({ id: 'first' }), mockArtifact({ id: 'second' })]
  const page = cardPage({ items, total: 4, limit: 2, offset: 2 })
  expect(page).toMatchObject({
    total: 4,
    limit: 2,
    offset: 2,
    items: [{ id: 'first' }, { id: 'second' }],
  })
  for (const card of page.items) {
    expect(card).not.toHaveProperty('keywords')
    expect(card).not.toHaveProperty('sourceUrl')
    expect(card.stats).not.toHaveProperty('installs')
  }
  expect(items[0]?.sourceUrl).toBeDefined()
})
