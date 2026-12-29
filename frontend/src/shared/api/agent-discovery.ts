import { splitLocalePath } from '@/shared/config/i18n'
import {
  coveringLlmsTxt,
  htmlPathFromMarkdownAlias,
  markdownUrl,
} from '@/shared/lib/seo'

/**
 * Agent-discovery `Link` headers (RFC 8288).
 *
 * Every HTML or markdown document carries pointers to the machine-readable
 * doors into the catalog, so an agent that lands on any page learns — without
 * parsing the markup — where the api-catalog, the OpenAPI description, the
 * human docs, the bulk snapshot and the covering llms.txt are. RFC 9727 only
 * asks for the api-catalog link on the origin root; repeating the set on every
 * page costs a handful of headers and removes the homepage as a single point
 * of discovery.
 *
 * When the page has a markdown representation, an `alternate` link points at
 * the `.md` alias (llms.txt v2). `Accept: text/markdown` still works on the
 * HTML URL; the alias is what agents following llms.txt actually GET.
 */
const DISCOVERY_LINKS = [
  '</.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"',
  '</openapi.json>; rel="service-desc"; type="application/vnd.oai.openapi+json"',
  '</docs>; rel="service-doc"; type="text/html"',
  '</api/v1/catalog/snapshot>; rel="describedby"; type="application/json"',
  '</api/v1/market/index.json>; rel="service-desc"; type="application/json"; title="DSH plugin market index"',
] as const

export function withDiscoveryLinks(
  response: Response,
  requestUrl: string,
  hasMarkdownAlternate: boolean,
): Response {
  const contentType = response.headers.get('content-type') ?? ''
  const isHtml = contentType.startsWith('text/html')
  const isMarkdown = contentType.startsWith('text/markdown')
  if (response.status !== 200 || (!isHtml && !isMarkdown)) return response

  const url = new URL(requestUrl)
  const { locale, path } = splitLocalePath(url.pathname)
  const htmlPath = htmlPathFromMarkdownAlias(path) ?? path
  const decorated = new Response(response.body, response)
  for (const link of DISCOVERY_LINKS) decorated.headers.append('Link', link)
  decorated.headers.append(
    'Link',
    `<${coveringLlmsTxt(htmlPath)}>; rel="describedby"; type="text/markdown"`,
  )
  // Explicit aliases duplicate the human-facing URL. Never apply this to
  // Accept negotiation on the canonical URL itself.
  if (isMarkdown && htmlPath !== path) {
    decorated.headers.set('X-Robots-Tag', 'noindex, follow')
  }
  if (isHtml && hasMarkdownAlternate) {
    const markdownHref = markdownUrl(url.origin, locale, htmlPath, url.searchParams)
    decorated.headers.append('Link', `<${markdownHref}>; rel="alternate"; type="text/markdown"`)
    decorated.headers.append('Vary', 'Accept')
  }
  return decorated
}
