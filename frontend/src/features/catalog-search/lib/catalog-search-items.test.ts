import { describe, expect, it, vi } from 'vitest'
import { mockArtifact } from '@/entities/artifact/model/artifact.fixture'
import type { CommandItem } from '@/shared/ui/motion/command-palette'
import {
  artifactPath,
  browseSearchPath,
  catalogSearchItems,
} from './catalog-search-items'

const label = 'Search for “postgres”'

const commands: CommandItem[] = [
  { id: '/browse', label: 'Browse', onSelect: () => undefined },
]

describe('catalogSearchItems', () => {
  it('encodes punctuation and spaces in catalog queries', () => {
    expect(browseSearchPath('A&B #1')).toBe('/browse?q=A%26B%20%231')
  })

  it('lists navigation when the query is empty', () => {
    const items = catalogSearchItems('', commands, [mockArtifact()], label, vi.fn(), vi.fn())
    expect(items).toEqual(commands)
  })

  it('puts a catalog search row first so Enter searches plugins', () => {
    const onBrowse = vi.fn()
    const items = catalogSearchItems(
      'postgres',
      commands,
      [],
      label,
      onBrowse,
      vi.fn(),
    )

    expect(items[0]?.id).toBe('browse-search')
    expect(items[0]?.label).toBe(label)
    items[0]?.onSelect()
    expect(onBrowse).toHaveBeenCalledWith('postgres')
  })

  it('offers each catalog hit as its own destination', () => {
    const onArtifact = vi.fn()
    const hit = mockArtifact({
      id: 'dsh-postgres-mcp',
      displayName: 'Postgres MCP',
      summary: 'Talk to Postgres.',
      keywords: ['sql'],
    })
    const items = catalogSearchItems(
      'postgres',
      commands,
      [hit],
      label,
      vi.fn(),
      onArtifact,
    )

    expect(items.map((item) => item.id)).toEqual(['browse-search', 'artifact:dsh-postgres-mcp'])
    expect(items[1]?.label).toBe('Postgres MCP')
    items[1]?.onSelect()
    expect(onArtifact).toHaveBeenCalledWith('dsh-postgres-mcp')
    expect(artifactPath(hit.id)).toBe('/a/dsh-postgres-mcp')
  })

  it('preserves server results even when the label does not contain the term', () => {
    const hits = [mockArtifact({ displayName: 'SQL toolkit' })]
    const items = catalogSearchItems('postgres', commands, hits, label, vi.fn(), vi.fn())
    expect(items.map((item) => item.label)).toEqual([label, 'SQL toolkit'])
  })
})
