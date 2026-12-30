import { ArticleBody } from '@/shared/ui/article-body'
import { EmptyState } from '@/shared/ui/empty-state'
import { LocaleLink, LocaleNavLink } from '@/shared/ui/locale-link'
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
  const items = toc ?? []

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 [overflow-wrap:anywhere] sm:px-6 sm:py-10 lg:py-14">
      <nav
        aria-label={t('blog.seriesNav')}
        className="mb-8 flex flex-wrap gap-1"
      >
        {seriesNav.map((item) => {
          const active =
            item.id === 'all'
              ? currentSeries === undefined
              : item.id === currentSeries
          return (
            <LocaleNavLink
              key={item.id}
              to={item.href}
              className={cn(
                'press inline-flex min-h-9 items-center rounded-full px-3 text-sm font-medium',
                active
                  ? 'bg-muted text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {item.title}
            </LocaleNavLink>
          )
        })}
      </nav>
      <ArticleBody toc={items}>{children}</ArticleBody>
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
    <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2">
      {posts.map((post, index) => (
        <li key={post.url}>
          <LocaleLink to={post.url} className="group block">
            <div className="overflow-hidden rounded-xl border border-border bg-muted">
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
            <p className="mt-4 text-xs font-medium tracking-wide text-muted-foreground uppercase">
              <time dateTime={post.date}>
                {dates.format(new Date(post.date))}
              </time>
              <span aria-hidden="true"> · </span>
              {post.seriesTitle}
            </p>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-balance group-hover:underline group-hover:decoration-border-strong group-hover:underline-offset-[3px]">
              {post.title}
            </h2>
            {post.description === '' ? null : (
              <p className="mt-2 line-clamp-3 text-pretty text-muted-foreground">
                {post.description}
              </p>
            )}
          </LocaleLink>
        </li>
      ))}
    </ul>
  )
}
