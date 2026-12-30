import type { Container } from '@dsh-fish/backend/infrastructure/container.js'
import { localizedPath, splitLocalePath, translate, type Locale } from '@/shared/config/i18n'
import {
  CATEGORIES,
  DEFAULT_PAGE_SIZE,
  TOPICS,
  isArtifactKind,
  listingOffset,
  browseQuery,
  isDomainError,
  type CatalogQuery,
  kindPluralKey,
} from '@/entities/artifact'
import { htmlPathFromMarkdownAlias, markdownUrl } from '@/shared/lib/seo'
import { prefersMarkdown } from './negotiate'
import { markdownResponse } from './response'
import { notFoundMarkdownResponse } from './not-found'
import { artifactMarkdown, listingItemMarkdown } from './artifact'
import { productDocsMarkdown, supportsProductDocsMarkdown } from '@/pages/docs'
import { blogMarkdown, supportsBlogMarkdown } from '@/pages/blog'

/**
 * Whether the path serves a markdown representation under
 * `Accept: text/markdown`. The Worker uses this to decide whether an HTML page
 * may advertise `rel="alternate"; type="text/markdown"` in its Link headers.
 * Artifact ids are not checked for existence: a missing artifact answers 404,
 * and error pages carry no discovery links.
 */
export function supportsMarkdownNegotiation(pathname: string): boolean {
  const { path } = splitLocalePath(pathname)
  if (path === '/' || path === '/browse') return true
  if (/^\/a\/[^/]+$/.test(path)) return true
  if (collection(path)) return true
  return supportsProductDocsMarkdown(path) || supportsBlogMarkdown(path)
}

/** Path filters take precedence over query noise on curated landings. */
function collection(path: string): { label: string; query: CatalogQuery } | undefined {
  const match = /^\/(kind|category|for)\/([\w-]+)$/.exec(path)
  if (!match) return undefined
  const id = match[2]!
  if (match[1] === 'kind' && isArtifactKind(id)) {
    return { label: kindPluralKey(id), query: { kinds: [id] } }
  }
  if (match[1] === 'category') {
    const category = CATEGORIES.find((entry) => entry.id === id)
    if (category) return { label: category.labelKey, query: { categories: [id] } }
  }
  if (match[1] === 'for') {
    const topic = TOPICS.find((entry) => entry.id === id)
    if (topic) return { label: topic.labelKey, query: { topics: [id] } }
  }
  return undefined
}

/**
 * The markdown side of content negotiation.
 *
 * Returns a markdown Response for the catalog's content pages when the client
 * asks for `text/markdown`, or when the path is a v2 `.md` alias
 * (`/docs/cli.md`, `/index.md`). Anything else — browsers on HTML URLs, pages
 * whose value is their UI (submit, dashboard, auth), and unknown or invalid
 * paths — falls through to the React Router handler unchanged.
 */
export async function maybeMarkdownResponse(
  request: Request,
  container: Container,
): Promise<Response | null> {
  const url = new URL(request.url)
  const { locale, path: rawPath } = splitLocalePath(url.pathname)
  const alias = htmlPathFromMarkdownAlias(rawPath)
  if (alias === undefined && !prefersMarkdown(request.headers.get('accept'))) return null

  const path = alias ?? rawPath
  const origin = container.config.baseUrl

  const artifactMatch = /^\/a\/([^/]+)$/.exec(path)
  if (artifactMatch !== null) {
    return artifactResponse(container, origin, locale, artifactMatch[1]!, url)
  }

  if (path === '/') return homeResponse(container, origin, locale)

  const landing = collection(path)
  if (path === '/browse' || landing) {
    const filters = landing
      ? { ...landing.query, sort: 'popular', offset: listingOffset(url.searchParams) }
      : browseQuery(url.searchParams)
    if (filters?.offset === undefined) {
      return notFoundMarkdownResponse(origin, locale)
    }
    return listingResponse(container, locale, path, url.searchParams, filters, landing?.label ?? 'browse.title')
  }

  const docsMarkdown = productDocsMarkdown(path, locale)
  if (docsMarkdown !== undefined) return markdownResponse(docsMarkdown)

  const blog = blogMarkdown(path, locale)
  if (blog !== undefined) return markdownResponse(blog)

  return null
}

async function artifactResponse(
  container: Container,
  origin: string,
  locale: Locale,
  artifactId: string,
  url: URL,
): Promise<Response | null> {
  try {
    const profile = url.searchParams.get('profile') ?? undefined
    const { artifact, plan } = await container.useCases.getArtifactDetail.preview(
      artifactId,
      locale,
      profile,
    )
    return markdownResponse(artifactMarkdown(origin, locale, artifact, plan))
  } catch (error) {
    if (isDomainError(error) && (error.code === 'NOT_FOUND' || error.code === 'INVALID_ARGUMENT')) {
      return notFoundMarkdownResponse(origin, locale)
    }
    throw error
  }
}

async function homeResponse(
  container: Container,
  origin: string,
  locale: Locale,
): Promise<Response> {
  const trending = await container.useCases.searchArtifacts.execute({
    locale,
    sort: 'popular',
    limit: 20,
  })

  const lines: string[] = [
    '---',
    `title: ${translate(locale, 'app.name')}`,
    `description: ${translate(locale, 'app.description')}`,
    `image: ${origin}/og.png`,
    '---',
    '',
    `# ${translate(locale, 'app.name')}`,
    '',
    translate(locale, 'app.description'),
    '',
    `- ${translate(locale, 'markdown.browseAll')}: ${origin}${localizedPath(locale, '/browse.md')}`,
    `- ${translate(locale, 'markdown.catalogSnapshot')}: ${origin}/api/v1/catalog/snapshot`,
    '',
    `## ${translate(locale, 'home.trending')}`,
    '',
    ...trending.items.map((item) => listingItemMarkdown(origin, locale, item)),
    '',
  ]

  return markdownResponse(lines.join('\n'))
}

async function listingResponse(
  container: Container,
  locale: Locale,
  path: string,
  params: URLSearchParams,
  filters: CatalogQuery,
  label: string,
): Promise<Response> {
  const origin = container.config.baseUrl
  const title = translate(locale, label)
  const { total, items, limit, offset } = await container.useCases.searchArtifacts.execute({
    ...filters,
    locale,
    limit: DEFAULT_PAGE_SIZE,
  })

  const links = []
  if (offset > 0) {
    links.push({ rel: 'prev', key: 'browse.previous', start: Math.max(0, offset - limit) })
  }
  if (offset + limit < total) {
    links.push({ rel: 'next', key: 'browse.next', start: offset + limit })
  }
  const navigation = links.map(({ rel, key, start }) => ({
    rel,
    text: translate(locale, key),
    url: markdownUrl(origin, locale, path, params, start),
  }))
  const lines = [
    '---',
    `title: ${JSON.stringify(`${title} — ${translate(locale, 'app.name')}`)}`,
    `description: ${JSON.stringify(translate(locale, 'seo.browse.description'))}`,
    '---',
    '',
    `# ${title}`,
    '',
    translate(locale, 'markdown.resultCount', { count: total }),
    '',
    ...items.map((item) => listingItemMarkdown(origin, locale, item)),
    '',
    ...navigation.map(({ text, url }) => `- [${text}](${url})`),
    '',
  ]
  const response = markdownResponse(lines.join('\n'))
  for (const { rel, url } of navigation) {
    response.headers.append('Link', `<${url}>; rel="${rel}"; type="text/markdown"`)
  }
  return response
}
