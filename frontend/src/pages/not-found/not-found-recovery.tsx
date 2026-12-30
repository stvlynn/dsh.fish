import { EmptyState } from '@/shared/ui/empty-state'
import { HomeIcon } from '@/shared/ui/icon'
import { localizedPath, useLocale, useT } from '@/shared/config/i18n'
import { LocaleLink } from '@/shared/ui/locale-link'

/** Both the catch-all route and a missing entity can return the same HTTP 404. */
export function RecoveryPage({ missing = true }: { missing?: boolean }) {
  const t = useT()
  const locale = useLocale()
  const title = t(missing ? 'notFound.title' : 'common.error')
  return (
    <main id="main" className="mx-auto flex min-h-[80svh] max-w-2xl flex-col items-center justify-center px-5 py-8 text-center">
      <title>{title}</title>
      <meta name="robots" content="noindex, follow" />
      <EmptyState scene={missing ? 'flukes' : 'beacon'} size="page">
        <h1 className="font-display text-4xl tracking-tight text-foreground">{title}</h1>
        {missing ? <p>{t('notFound.body')}</p> : null}
      </EmptyState>
      <a
        href={localizedPath(locale, '/')}
        className="press material-face-primary mt-3 inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-medium text-brand-foreground"
      >
        <HomeIcon className="size-4" weight="bold" />
        {t('notFound.home')}
      </a>
      {missing ? <NotFoundRecovery /> : null}
    </main>
  )
}

function NotFoundRecovery() {
  const t = useT()

  return (
    <nav aria-label={t('notFound.next')} className="mt-8 w-full max-w-sm text-left">
      <h2 className="text-sm font-medium text-foreground">{t('notFound.next')}</h2>
      <ul className="mt-2 grid gap-x-5 text-sm sm:grid-cols-2 [&_a]:inline-flex [&_a]:min-h-10 [&_a]:items-center text-muted-foreground">
        <li>
          <a href="/sitemap.xml" className="underline-offset-4 hover:text-foreground hover:underline">
            {t('notFound.sitemap')}
          </a>
        </li>
        <li>
          <a href="/llms.txt" className="underline-offset-4 hover:text-foreground hover:underline">
            {t('notFound.llms')}
          </a>
        </li>
        <li>
          <LocaleLink to="/docs" className="underline-offset-4 hover:text-foreground hover:underline">
            {t('notFound.docs')}
          </LocaleLink>
        </li>
        <li>
          <LocaleLink to="/blog" className="underline-offset-4 hover:text-foreground hover:underline">
            {t('notFound.blog')}
          </LocaleLink>
        </li>
        <li>
          <LocaleLink
            to="/docs/developers"
            className="underline-offset-4 hover:text-foreground hover:underline"
          >
            {t('notFound.developers')}
          </LocaleLink>
        </li>
        <li>
          <a href="/openapi.json" className="underline-offset-4 hover:text-foreground hover:underline">
            {t('notFound.openapi')}
          </a>
        </li>
        <li>
          <a
            href="/api/v1/artifacts"
            className="underline-offset-4 hover:text-foreground hover:underline"
          >
            {t('notFound.api')}
          </a>
        </li>
      </ul>
    </nav>
  )
}
