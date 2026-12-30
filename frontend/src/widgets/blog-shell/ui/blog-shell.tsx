import { ArticleBody } from '@/shared/ui/article-body'
import { EmptyState } from '@/shared/ui/empty-state'
import { LocaleLink } from '@/shared/ui/locale-link'
import { localeDefinition, useLocale, useT } from '@/shared/config/i18n'
import { cn } from '@/shared/lib/utils'
import type {
  BlogPostCard,
  BlogSeriesNavItem,
  BlogTocItem,
} from '../model/types'

export function BlogShell({
  seriesNav,
  currentSeries,
  toc,
  children,
}: {
  seriesNav: readonly BlogSeriesNavItem[]
  currentSeries?: string
  toc?: readonly BlogTocItem[]
  children: React.ReactNode
}) {
  const t = useT()

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 [overflow-wrap:anywhere] sm:px-6 sm:py-10">
      <nav
        aria-label={t('blog.seriesNav')}
        className="material-well rounded-continuous-xl mb-5 flex w-fit max-w-full flex-wrap gap-0.5 p-1 sm:mb-6"
      >
        {seriesNav.map((item) => {
          const active =
            item.id === 'all'
              ? currentSeries === undefined
              : item.id === currentSeries
          return (
            <LocaleLink
              key={item.id}
              to={item.href}
              aria-current={active ? (toc ? 'location' : 'page') : undefined}
              className={cn(
                'inline-flex min-h-11 min-w-0 flex-auto items-center justify-center rounded-lg px-3 text-center text-sm sm:min-h-9',
                active
                  ? 'material-thumb font-medium text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {item.title}
            </LocaleLink>
          )
        })}
      </nav>
      <ArticleBody toc={toc ?? []}>{children}</ArticleBody>
    </div>
  )
}

export function BlogPostList({ posts }: { posts: readonly BlogPostCard[] }) {
  const t = useT()
  const locale = useLocale()
  if (posts.length === 0) {
    return (
      <EmptyState scene="book" size="panel">
        <p>{t('blog.empty')}</p>
      </EmptyState>
    )
  }

  const dates = new Intl.DateTimeFormat(localeDefinition(locale).tag, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  })
  return (
    <ul className="grid gap-x-5 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post, index) => (
        <li key={post.url} className="min-w-0">
          <LocaleLink to={post.url} className="group block rounded-continuous-xl">
            <div className="rounded-continuous-xl overflow-hidden bg-muted">
              <img
                src={post.cover}
                alt=""
                width={1600}
                height={900}
                loading={index < 2 ? 'eager' : 'lazy'}
                fetchPriority={index === 0 ? 'high' : 'auto'}
                className="aspect-video w-full object-cover transition-opacity duration-150 group-hover:opacity-90"
              />
            </div>
            <p className="mt-2.5 text-xs text-muted-foreground">
              <time dateTime={post.date}>
                {dates.format(new Date(post.date))}
              </time>
              {post.seriesTitle ? (
                <>
                  <span aria-hidden="true"> · </span>
                  {post.seriesTitle}
                </>
              ) : null}
            </p>
            <h2 className="mt-1 text-lg leading-snug font-semibold tracking-tight text-balance group-hover:underline group-hover:underline-offset-4">
              {post.title}
            </h2>
          </LocaleLink>
        </li>
      ))}
    </ul>
  )
}
