import { data, Form, useSearchParams } from 'react-router'
import type { Route } from './+types/browse-page'
import { cardPage, browseQuery, DEFAULT_PAGE_SIZE } from '@/entities/artifact'
import { hubContext } from '@/shared/api/hub-context'
import { settleTogether } from '@/shared/lib/settle-together'
import { CatalogGrid } from '@/widgets/catalog-grid/catalog-grid'
import { CatalogFilters } from '@/widgets/catalog-filters/catalog-filters'
import { CatalogPagination } from '@/widgets/catalog-pagination/catalog-pagination'
import { requireLocale, translate, useT } from '@/shared/config/i18n'
import { useLocalePath } from '@/shared/ui/locale-link'
import { breadcrumbLd, collectionLd, errorMeta, pageMeta } from '@/shared/lib/seo'
import { SearchIcon, SortIcon } from '@/shared/ui/icon'

/**
 * Search and faceted browse.
 *
 * Only the bare `/browse` is offered to the index. Every query — a search term,
 * a filter combination, a page offset — produces a near-duplicate of a listing
 * that is already reachable at `/kind/<kind>` or `/category/<category>`, and a
 * catalog of thousands can mint effectively unlimited such URLs. They stay
 * `noindex, follow`: a crawler still walks through them to the plugin pages
 * they link to, which is the only thing worth reaching here.
 */
export function meta({ loaderData, params }: Route.MetaArgs): Route.MetaDescriptors {
  if (!loaderData) return errorMeta(params.locale)
  const { origin, locale, filtered, results, query } = loaderData
  const title = query
    ? `${translate(locale, 'browse.searchTitle', { query })} — ${translate(locale, 'app.name')}`
    : translate(locale, 'browse.pageTitle')

  return pageMeta({
    origin,
    locale,
    path: '/browse',
    title,
    description: translate(locale, 'seo.browse.description'),
    index: !filtered,
    jsonLd: filtered
      ? []
      : [
          breadcrumbLd(origin, locale, [
            { name: translate(locale, 'app.name'), path: '/' },
            { name: translate(locale, 'browse.title'), path: '/browse' },
          ]),
          collectionLd(origin, locale, {
            path: '/browse',
            name: translate(locale, 'browse.title'),
            description: translate(locale, 'seo.browse.description'),
            items: results.items.map((item) => ({
              name: item.displayName,
              path: `/a/${item.id}`,
            })),
          }),
        ],
  })
}

export async function loader({ context, params, request }: Route.LoaderArgs) {
  const locale = requireLocale(params.locale)
  const url = new URL(request.url)
  const { container } = context.get(hubContext)
  const filters = browseQuery(url.searchParams)
  // Refuse impossible facet unions before querying either search or facets.
  if (!filters) {
    throw data({ message: translate(locale, 'notFound.body') }, { status: 404 })
  }

  const [results, facets] = await settleTogether([
    container.useCases.searchArtifacts.execute({
      locale,
      ...filters,
      limit: DEFAULT_PAGE_SIZE,
    }),
    container.useCases.listCatalogFacets.execute(),
  ])

  return {
    results: cardPage(results),
    facets,
    locale,
    query: filters.text ?? '',
    origin: container.config.baseUrl,
    // Any narrowing at all makes this a view of the catalog rather than the
    // catalog, and views are not what gets indexed.
    filtered: [...url.searchParams.keys()].length > 0,
  }
}

export default function BrowsePage({ loaderData }: Route.ComponentProps) {
  const { results, facets } = loaderData
  const t = useT()
  const localePath = useLocalePath()
  const [params] = useSearchParams()
  const query = params.get('q') ?? ''
  const sort = params.get('sort') ?? ''

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-5 [overflow-wrap:anywhere] sm:mb-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h1 className="line-clamp-2 font-display text-3xl tracking-tight sm:text-4xl">
            {query ? t('browse.searchTitle', { query }) : t('browse.title')}
          </h1>
          {results.total > 0 && (
            <p role="status" className="text-sm tabular-nums text-muted-foreground">
              {results.total} {t('browse.resultCount')}
            </p>
          )}
        </div>
        <Form
          role="search"
          method="get"
          action={localePath('/browse')}
          className="mt-4 flex flex-wrap gap-2"
        >
          {/* `basis-full` below `sm`: the sort select and the submit button take
              close to 300px between them, which on a phone leaves the field too
              narrow to read a query back in. Its own row above them instead. */}
          <div className="relative min-w-0 basis-full sm:flex-1 sm:basis-auto">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              key={query}
              type="search"
              name="q"
              defaultValue={query}
              aria-label={t('nav.search')}
              placeholder={t('home.searchPlaceholder')}
              className="material-field h-11 w-full rounded-full pl-10 pr-4 text-base placeholder:text-muted-foreground"
            />
          </div>
          {/* The glyph sits inside the control's box rather than beside it, so
              the row keeps three fields and not five. The native disclosure
              arrow stays: it is the only thing that says "this is a select". */}
          <div className="relative min-w-0 max-w-full grow sm:grow-0">
            <SortIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <select
              key={sort}
              name="sort"
              defaultValue={sort}
              aria-label={t('browse.sort')}
              className="material-face h-11 w-full max-w-full rounded-full pl-9 pr-3 text-base sm:text-sm"
            >
              <option value="">{t('browse.sort.relevance')}</option>
              <option value="popular">{t('browse.sort.popular')}</option>
              <option value="rising">{t('browse.sort.rising')}</option>
              <option value="recent">{t('browse.sort.recent')}</option>
              <option value="name">{t('browse.sort.name')}</option>
            </select>
          </div>
          {/* Filters chosen in the rail must survive a re-search. */}
          {params.getAll('kind').map((kind) => (
            <input key={`kind-${kind}`} type="hidden" name="kind" value={kind} />
          ))}
          {params.getAll('category').map((category) => (
            <input key={`cat-${category}`} type="hidden" name="category" value={category} />
          ))}
          {params.getAll('topic').map((topic) => (
            <input key={`topic-${topic}`} type="hidden" name="topic" value={topic} />
          ))}
          {params.get('verified') === 'true' && <input type="hidden" name="verified" value="true" />}
          <button
            type="submit"
            className="press material-face-primary inline-flex min-h-11 grow items-center justify-center gap-2 rounded-full px-4 sm:grow-0 sm:px-5 text-sm font-semibold text-brand-foreground"
          >
            <SearchIcon className="size-4" weight="bold" />
            {t('home.searchAction')}
          </button>
        </Form>
      </header>

      <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-6">
        <CatalogFilters facets={facets} />

        <div className="min-w-0">
          <CatalogGrid artifacts={results.items} />
          <CatalogPagination
            basePath="/browse"
            total={results.total}
            limit={results.limit}
            offset={results.offset}
          />
        </div>
      </div>
    </div>
  )
}
