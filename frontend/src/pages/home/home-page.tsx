import { Form } from 'react-router'
import smallWhale from './assets/breach-420.avif'
import largeWhale from './assets/breach-750.avif'
import type { Route } from './+types/home-page'
import { hubContext } from '@/shared/api/hub-context'
import { settleTogether } from '@/shared/lib/settle-together'
import { CatalogGrid } from '@/widgets/catalog-grid/catalog-grid'
import { cardData } from '@/entities/artifact'
import { KindIcon } from '@/entities/artifact/ui/kind-icon'
import { kindDescriptionKey, kindPluralKey } from '@/entities/artifact/model/types'
import { ForwardIcon, SearchIcon } from '@/shared/ui/icon'
import { requireLocale, translate, useT } from '@/shared/config/i18n'
import { LocaleLink, useLocalePath } from '@/shared/ui/locale-link'
import { collectionLd, errorMeta, organizationLd, pageMeta, websiteLd } from '@/shared/lib/seo'
import { AnimatedNumber } from '@/shared/ui/animated-number'

export function meta({ loaderData, params }: Route.MetaArgs): Route.MetaDescriptors {
  if (!loaderData) return errorMeta(params.locale)
  const { origin, locale, trending, rising, recent } = loaderData
  return pageMeta({
    origin,
    locale,
    path: '/',
    title: translate(locale, 'seo.home.title', {
      name: translate(locale, 'app.name'),
      tagline: translate(locale, 'app.tagline'),
    }),
    description: translate(locale, 'app.description'),
    // The site-level nodes are emitted once, here, and referenced by `@id`
    // from every other page rather than repeated on each of them.
    jsonLd: [
      websiteLd(origin, locale),
      organizationLd(origin, locale),
      collectionLd(origin, locale, {
        path: '/',
        name: translate(locale, 'home.heroTitle'),
        description: translate(locale, 'home.heroSubtitle'),
        items: [...trending, ...rising, ...recent].map((item) => ({
          name: item.displayName,
          path: `/a/${item.id}`,
        })),
      }),
    ],
  })
}

/**
 * Server-side data for the landing page.
 *
 * Four reads in parallel rather than in sequence: D1 round trips dominate the
 * response, so serializing them would multiply the page's time to first byte
 * for no reason.
 */
export async function loader({ context, params }: Route.LoaderArgs) {
  const locale = requireLocale(params.locale)
  const { container } = context.get(hubContext)
  const { searchArtifacts, listCatalogFacets } = container.useCases

  const [trending, risingPool, recentPool, facets] = await settleTogether([
    searchArtifacts.execute({ sort: 'popular', limit: 6, locale }),
    // Over-fetch, then subtract what the first rail already shows. Two rails
    // listing the same artifacts is the same page twice.
    searchArtifacts.execute({ sort: 'rising', limit: 12, locale }),
    searchArtifacts.execute({ sort: 'recent', limit: 12, locale }),
    listCatalogFacets.execute(),
  ])

  const shown = new Set(trending.items.map((item) => item.id))
  // A zero velocity is an unmeasured artifact, not a rising one, and a rail of
  // those would only repeat the trending list in a different order.
  const rising = risingPool.items
    .filter((item) => item.starVelocity7d > 0 && !shown.has(item.id))
    .slice(0, 3)
  for (const item of rising) shown.add(item.id)
  const recent = recentPool.items.filter((item) => !shown.has(item.id)).slice(0, 3)

  return {
    trending: trending.items.map(cardData),
    rising: rising.map(cardData),
    recent: recent.map(cardData),
    kinds: facets.kinds.map(({ kind, count }) => ({ kind, count })),
    locale,
    origin: container.config.baseUrl,
  }
}

export default function HomePage({ loaderData }: Route.ComponentProps) {
  const { trending, rising, recent, kinds } = loaderData
  const t = useT()
  const localePath = useLocalePath()
  const total = kinds.reduce((sum, facet) => sum + facet.count, 0)

  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-4 px-5 pb-10 pt-6 sm:px-6 md:grid-cols-[1.12fr_1fr] md:gap-6 md:py-14 lg:py-16">
        <div className="min-w-0">
          <h1 className="font-display text-balance [overflow-wrap:anywhere] text-[clamp(2.6rem,5vw,4.1rem)] leading-[1.02] tracking-[-0.035em]">
            {t('home.heroTitle')}
          </h1>
          <p className="mt-4 max-w-[47ch] text-pretty text-base leading-relaxed text-muted-foreground lg:text-lg">
            {t('home.heroSubtitle')}
          </p>

          <Form
            role="search"
            action={localePath('/browse')}
            method="get"
            className="mt-6 flex items-center gap-2 rounded-full border border-border-strong bg-card p-1.5 pl-5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring"
          >
            <SearchIcon className="size-5 shrink-0 text-muted-foreground" weight="bold" />
            <input
              type="search"
              name="q"
              aria-label={t('nav.search')}
              placeholder={t('home.searchPlaceholder')}
              className="h-11 min-w-0 flex-1 bg-transparent px-1 text-base outline-none placeholder:text-muted-foreground"
            />
            <button
              type="submit"
              className="press material-face-primary inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-5 text-sm font-semibold text-brand-foreground"
            >
              {t('home.searchAction')}
              <ForwardIcon className="hidden size-4 sm:block" weight="bold" />
            </button>
          </Form>

          <nav aria-label={t('home.byKind')} className="mt-4 flex flex-wrap items-center gap-1.5">
            {kinds.map((facet) => (
              <LocaleLink
                key={facet.kind}
                to={`/kind/${facet.kind}`}
                title={t(kindDescriptionKey(facet.kind))}
                className="press material-face inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium"
              >
                <KindIcon kind={facet.kind} className="size-4 shrink-0" />
                {t(kindPluralKey(facet.kind))}
                <span className="text-xs text-muted-foreground tabular-nums">{facet.count}</span>
              </LocaleLink>
            ))}
          </nav>
        </div>

        <img
          width="750"
          fetchPriority="high"
          height="500"
          alt=""
          src={largeWhale}
          srcSet={`${smallWhale} 420w, ${largeWhale} 750w`}
          sizes="(max-width: 767px) 225px, (max-width: 1152px) 44vw, 500px"
          className="row-start-1 mx-auto w-52 sm:w-64 md:col-start-2 md:w-full"
        />
      </section>

      <div className="mx-auto max-w-6xl space-y-12 px-5 pb-16 sm:px-6">
        <Rail title={t('home.trending')} to="/browse" linkKey="home.browseAll" total={total}>
          <CatalogGrid artifacts={trending} />
        </Rail>

        {rising.length > 0 ? (
          <Rail title={t('home.rising')} to="/browse?sort=rising" linkKey="home.seeRising">
            <CatalogGrid artifacts={rising} />
          </Rail>
        ) : null}

        {recent.length > 0 ? (
          <Rail title={t('home.recentlyUpdated')} to="/browse?sort=recent" linkKey="home.seeRecent">
            <CatalogGrid artifacts={recent} />
          </Rail>
        ) : null}
      </div>
    </>
  )
}

function Rail({
  title,
  to,
  linkKey,
  total,
  children,
}: {
  title: string
  to: string
  linkKey: string
  total?: number
  children: React.ReactNode
}) {
  const t = useT()
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-[2rem] leading-tight tracking-tight">{title}</h2>
        <LocaleLink
          to={to}
          className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium hover:underline"
        >
          {t(linkKey)}
          {total !== undefined ? (
            <span className="text-muted-foreground">
              (<AnimatedNumber value={total} /><span className="sr-only"> {t('home.statsArtifacts')}</span>)
            </span>
          ) : null}
          <ForwardIcon className="size-3.5" weight="bold" />
        </LocaleLink>
      </div>
      {children}
    </section>
  )
}
