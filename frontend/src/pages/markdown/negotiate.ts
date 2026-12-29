import { prefersMarkdown } from '@/shared/lib/prefers-markdown'

export { prefersMarkdown }

/**
 * Whether a 404 should be served as markdown rather than the HTML error page.
 *
 * Browsers send `text/html` and keep the HTML 404. curl's default Accept
 * wildcard (and an empty Accept) get a short markdown recovery map, which is
 * what agent auditors fetch when they probe a missing path.
 */
export function wantsMarkdownNotFound(acceptHeader: string | null): boolean {
  if (prefersMarkdown(acceptHeader)) return true
  if (acceptHeader !== null && /application\/json/i.test(acceptHeader)) return false
  if (acceptHeader !== null && /text\/html/i.test(acceptHeader)) return false
  const trimmed = acceptHeader?.trim() ?? ''
  return trimmed === '' || trimmed === '*/*' || trimmed.toLowerCase().startsWith('*/*')
}

/** Rough token estimate, matching the four-characters-per-token convention. */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4)
}
