import type { Artifact } from '@/entities/artifact/model/types'
import { useT } from '@/shared/config/i18n'
import { badgePath } from '@/shared/lib/badge'
import { CopySnippet } from '@/shared/ui/copy-snippet'

/**
 * The Markdown an author pastes into their README so the badge links back here.
 *
 * The preview renders the badge route itself — what you see is byte-for-byte
 * what a README reader gets. The snippet links the image to the artifact page,
 * which is the whole point of the loop: every embedded badge is one more
 * doorway into the catalog.
 */
export function ReadmeBadge({ artifact, origin }: { artifact: Artifact; origin: string }) {
  const t = useT()
  const alt = t('artifact.badge.alt', { name: artifact.displayName })
  const markdown = `[![${alt}](${origin}${badgePath(artifact.id)})](${origin}/a/${artifact.id})`

  return (
    <details className="material-panel rounded-continuous-xl min-w-0 px-3 open:pb-3 sm:px-4 sm:open:pb-4">
      <summary className="material-text cursor-pointer py-3 text-sm font-semibold">
        {t('artifact.badge.title')}
      </summary>
      <img src={badgePath(artifact.id)} alt={alt} loading="lazy" className="art-badge h-5 w-auto max-w-full" />
      <CopySnippet text={markdown} className="mt-3" />
    </details>
  )
}
