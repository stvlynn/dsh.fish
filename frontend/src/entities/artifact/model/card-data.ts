import type { Artifact, PageDto } from './types'

/**
 * Loader data goes into both the SSR document and every client navigation.
 * Only send the fields the card actually uses. API and CLI keep the full DTO.
 */
export function cardData(item: Artifact) {
  return {
    id: item.id,
    kind: item.kind,
    displayName: item.displayName,
    summary: item.summary,
    grade: item.grade,
    verified: item.verified,
    deprecated: item.deprecated,
    maintenanceStatus: item.maintenanceStatus,
    starVelocity7d: item.starVelocity7d,
    stats: { stars: item.stats.stars, downloads: item.stats.downloads },
    ...(item.author && { author: { name: item.author.name } }),
    ...(item.ogImageUrl && { ogImageUrl: item.ogImageUrl }),
  }
}

export type CardData = ReturnType<typeof cardData>

export function cardPage(page: PageDto<Artifact>): PageDto<CardData> {
  return { ...page, items: page.items.map(cardData) }
}
