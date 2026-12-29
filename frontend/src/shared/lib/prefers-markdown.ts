/**
 * Content negotiation for agents.
 *
 * An agent asks for markdown with `Accept: text/markdown`; a browser never
 * sends that type, so HTML stays the default. The q-value rules are the
 * HTTP ones: an explicit `q=0` refuses the type, and a type that is more
 * acceptable than `text/html` wins.
 */
export function prefersMarkdown(acceptHeader: string | null): boolean {
  if (!acceptHeader || !/text\/(?:x-)?markdown/i.test(acceptHeader)) return false

  let markdownQ: number | undefined
  let htmlQ: number | undefined

  for (const part of acceptHeader.split(',')) {
    const [rawType, ...params] = part.trim().split(';')
    const type = rawType?.trim().toLowerCase()
    if (type === undefined || type === '') continue
    const qParam = params
      .map((param) => param.trim())
      .find((param) => /^q=/i.test(param))
    const q = qParam === undefined ? 1 : Number(qParam.slice(2))
    if (!Number.isFinite(q) || q < 0 || q > 1) continue

    if (type === 'text/markdown' || type === 'text/x-markdown') markdownQ = Math.max(q, markdownQ ?? 0)
    else if (type === 'text/html') htmlQ = Math.max(q, htmlQ ?? 0)
  }

  if (markdownQ === undefined || markdownQ === 0) return false
  // An explicit text/html with a higher q wins; a wildcard does not — an agent
  // that names text/markdown at all is asking for it.
  if (htmlQ !== undefined && htmlQ > markdownQ) return false
  return true
}
