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
    <details className="rounded-xl border border-border bg-card px-4 open:pb-4 sm:px-5">
      <summary className="cursor-pointer py-4 text-base font-semibold tracking-tight">
        {t('artifact.badge.title')}
      </summary>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {t('artifact.badge.description')}
      </p>
      <div className="mt-3">
        <img src={badgePath(artifact.id)} alt={alt} loading="lazy" className="h-5 w-auto" />
      </div>
      <CopySnippet text={markdown} className="mt-3" />
    </details>
  )
}
