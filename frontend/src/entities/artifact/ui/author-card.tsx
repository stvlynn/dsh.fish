import { githubAvatarUrl, githubLogin } from '@/shared/lib/github-avatar'
import { useT } from '@/shared/config/i18n'
import { Avatar } from '@/shared/ui/avatar'
import { ExternalLinkIcon, GithubIcon } from '@/shared/ui/icon'
import { cn } from '@/shared/lib/utils'

/** Compact attribution beside the repository and install links. */
export function AuthorCard({
  author,
  className,
}: {
  author: { name: string; url?: string }
  className?: string
}) {
  const t = useT()
  const avatarSrc = githubAvatarUrl(author.url)
  const github = githubLogin(author.url) !== undefined
  const frame = cn(
    'inline-flex min-h-10 min-w-0 max-w-full items-center gap-2',
    author.url && 'press rounded-full hover:underline hover:underline-offset-4',
    className,
  )

  const identity = (
    <>
      <Avatar src={avatarSrc} name={author.name} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="sr-only">{t('artifact.author')}</span>
        <span title={author.name} className="block truncate text-sm font-medium">{author.name}</span>
      </span>
      {author.url ? (
        github ? (
          <GithubIcon className="size-4 shrink-0 text-muted-foreground" weight="bold" />
        ) : (
          <ExternalLinkIcon className="size-4 shrink-0 text-muted-foreground" weight="bold" />
        )
      ) : null}
    </>
  )

  if (author.url) {
    return (
      <a href={author.url} target="_blank" rel="noreferrer noopener ugc" className={frame}>
        {identity}
      </a>
    )
  }

  return <div className={frame}>{identity}</div>
}
