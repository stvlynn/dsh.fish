import { describe, expect, it } from 'vitest'
import type { ArtifactRepository } from '../../domain/artifact/artifact-repository.js'
import { slug } from '../../domain/shared/slug.js'
import { ListSitemapEntries, SITEMAP_PAGE_SIZE } from './list-sitemap-entries.js'

function repositoryWith(total: number) {
  const requests: { limit: number; offset: number }[] = []
  const repository: Pick<ArtifactRepository, 'countPublicArtifacts' | 'listForSitemap'> = {
    countPublicArtifacts: async () => total,
    listForSitemap: async (request: { limit: number; offset: number }) => {
      requests.push(request)
      const available = Math.max(0, Math.min(request.limit, total - request.offset))
      return {
        items: Array.from({ length: available }, (_, index) => ({
          id: slug(`plugin-${request.offset + index}`),
          updatedAt: new Date('2026-01-01T00:00:00.000Z'),
        })),
        total,
        ...request,
      }
    },
  }

  return { repository, requests }
}

describe('ListSitemapEntries', () => {
  it.each([[0, 0], [1, 1], [SITEMAP_PAGE_SIZE, 1], [SITEMAP_PAGE_SIZE + 1, 2]])(
    'builds an index for %d artifacts without fetching any artifact page',
    async (total, fileCount) => {
      const { repository, requests } = repositoryWith(total)
      expect(await new ListSitemapEntries(repository).pageCount()).toBe(fileCount)
      expect(requests).toHaveLength(0)
    },
  )

  it('keeps current languages, unique URLs and the most recent translation or source update', async () => {
    const { repository } = repositoryWith(1)
    repository.listForSitemap = async (request, includeLocales) => {
      expect(includeLocales).toBe(true)
      return {
        items: [{
          id: slug('bundle'),
          updatedAt: new Date('2025-02-02'),
          locales: [
            { locale: 'en', updatedAt: new Date('2025-01-01') },
            { locale: 'ja', updatedAt: new Date('2025-02-03') },
            { locale: 'de', updatedAt: new Date('2025-02-03') },
          ],
        }],
        total: 1,
        ...request,
      }
    }
    const { items } = await new ListSitemapEntries(repository, ['en', 'ja', 'ko'], true).execute()
    expect(items[0]?.locales).toEqual([
      { locale: 'en', updatedAt: '2025-02-02T00:00:00.000Z' },
      { locale: 'ja', updatedAt: '2025-02-03T00:00:00.000Z' },
    ])
  })

  it('paginates the complete public catalog without dropping the final partial file', async () => {
    const total = SITEMAP_PAGE_SIZE * 2 + 17
    const { repository, requests } = repositoryWith(total)
    const useCase = new ListSitemapEntries(repository)

    const pages = await Promise.all([useCase.execute(0), useCase.execute(1), useCase.execute(2)])

    expect(pages.map((page) => page.items.length)).toEqual([
      SITEMAP_PAGE_SIZE,
      SITEMAP_PAGE_SIZE,
      17,
    ])
    expect(pages.every((page) => page.total === total && page.pageCount === 3)).toBe(true)
    expect(requests).toEqual([
      { limit: SITEMAP_PAGE_SIZE, offset: 0 },
      { limit: SITEMAP_PAGE_SIZE, offset: SITEMAP_PAGE_SIZE },
      { limit: SITEMAP_PAGE_SIZE, offset: SITEMAP_PAGE_SIZE * 2 },
    ])
  })
})
