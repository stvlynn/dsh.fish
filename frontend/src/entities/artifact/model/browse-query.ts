import type { SearchArtifactsInput } from '@dsh-fish/backend/application/use-case/search-artifacts.js'
import { ARTIFACT_SORTS } from '@dsh-fish/backend/domain/artifact/artifact-repository.js'
import { canonicalCategoryId } from '@dsh-fish/backend/domain/artifact/category.js'
import { exceededFacet, isArtifactKind, isTopic } from './types'

export type CatalogQuery = Pick<
  SearchArtifactsInput,
  'text' | 'kinds' | 'categories' | 'topics' | 'sort' | 'verifiedOnly' | 'offset'
>

export function listingOffset(params: URLSearchParams): number | undefined {
  const value = Number(params.get('offset') ?? 0)
  return Number.isSafeInteger(value) && value >= 0 ? value : undefined
}

/** The HTML and Markdown browse routes must narrow the same catalog. */
export function browseQuery(params: URLSearchParams): CatalogQuery | undefined {
  const text = params.get('q')
  const sort = params.get('sort')
  const offset = listingOffset(params)
  const facets = {
    kinds: [...new Set(params.getAll('kind'))],
    categories: [...new Set(params.getAll('category'))],
    topics: [...new Set(params.getAll('topic'))],
  }
  if (
    exceededFacet(facets) !== undefined ||
    !facets.kinds.every(isArtifactKind) ||
    !facets.categories.every((value) => canonicalCategoryId(value) !== undefined) ||
    (sort && !ARTIFACT_SORTS.some((key) => key === sort)) ||
    !facets.topics.every(isTopic) ||
    offset === undefined
  ) return undefined

  return {
    ...facets,
    ...(text ? { text } : {}),
    ...(sort ? { sort } : {}),
    ...(params.get('verified') === 'true' ? { verifiedOnly: true } : {}),
    offset,
  }
}
