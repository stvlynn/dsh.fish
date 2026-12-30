import { useSearchParams } from 'react-router'
import type { FacetsDto } from '@/entities/artifact/model/types'
import { canAddFacetValue, FACET_VALUE_LIMITS } from '@/entities/artifact/model/types'
import { KindIcon } from '@/entities/artifact/ui/kind-icon'
import { CategoryIcon } from '@/entities/artifact/ui/category-icon'
import { useT } from '@/shared/config/i18n'
import { LocaleLink } from '@/shared/ui/locale-link'
import { cn } from '@/shared/lib/utils'
import { CloseIcon, NextPageIcon, VerifiedIcon } from '@/shared/ui/icon'
import { toggleFilterPath } from './toggle-filter-path'

/**
 * Filter rail.
 *
 * Every control is a link that changes the URL rather than local state, so a
 * filtered view is shareable, back/forward works, and the server renders the
 * same page a crawler sees.
 *
 * Once a facet holds as many values as one query may combine, the unselected
 * choices stop being links. The server would refuse that URL with a 404, and a
 * link nobody can usefully follow is exactly what a crawler walks the catalog
 * through: each toggle was a fresh, uncacheable database query.
 */
export function CatalogFilters({ facets }: { facets: FacetsDto }) {
  const t = useT()
  const [params] = useSearchParams()
  const verified = params.get('verified') === 'true'
  const activeKinds = new Set(params.getAll('kind'))
  const activeCategories = new Set(params.getAll('category'))
  const kindsFull = !canAddFacetValue('kinds', activeKinds.size)
  const activeTopics = new Set(params.getAll('topic'))

  const count = activeKinds.size + activeCategories.size + activeTopics.size + Number(verified)

  return (
    <aside aria-label={t('browse.filters')} className="min-w-0 [overflow-wrap:anywhere]">
      <input
        type="checkbox"
        id="toggle-filters"
        aria-controls="catalog-filters"
        className="peer sr-only lg:hidden"
      />
      <label
        htmlFor="toggle-filters"
        className="material-face flex min-h-11 cursor-pointer items-center justify-between rounded-xl px-4 text-sm font-medium peer-checked:mb-5 peer-checked:[&>svg]:rotate-90 peer-focus-visible:outline-2 lg:hidden"
      >
        <span>{t('browse.filters')}{count > 0 ? ` (${count})` : null}</span>
        <NextPageIcon className="size-4" weight="bold" />
      </label>
      <div id="catalog-filters" className="material-panel rounded-continuous-2xl hidden flex-col gap-5 p-3.5 peer-checked:flex lg:flex">
        <section>
          <h2 className="text-sm font-medium text-foreground">{t('browse.kind')}</h2>
          <ul className="material-well mt-2 grid rounded-continuous-xl p-1 grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-1 lg:grid-cols-1">
            {facets.kinds.map((facet) => {
              const active = activeKinds.has(facet.kind)
              const unavailable = !active && kindsFull
              const className = cn(
                'flex min-h-10 items-center gap-2 rounded-lg px-2 py-2 text-sm transition-colors',
                active
                  ? 'material-thumb font-semibold text-foreground'
                  : unavailable
                    ? 'cursor-not-allowed text-muted-foreground/50'
                    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
              )
              const content = (
                <>
                  {/* A selected filter fills its mark. Colour and weight both
                      change, so the pressed state never rests on hue alone. */}
                  <KindIcon kind={facet.kind} className="size-4 shrink-0" weight={active ? 'fill' : 'bold'} />
                  <span className="min-w-0 flex-1">{t(facet.labelKey)}</span>
                  <span className="text-xs tabular-nums text-muted-foreground">{facet.count}</span>
                </>
              )
              return (
                <li key={facet.kind}>
                  {unavailable ? (
                    <span
                      aria-disabled="true"
                      title={t('browse.facetLimit', { limit: FACET_VALUE_LIMITS.kinds })}
                      className={className}
                    >
                      {content}
                    </span>
                  ) : (
                    <LocaleLink
                      to={toggleFilterPath(params, 'kind', facet.kind)}
                      // Client navigation, not a document load: the click fetches
                      // only this route's data, and the admission layer can tell
                      // an interactive reader from a crawler walking documents.
                      preventScrollReset
                      // The canonical home of this listing is `/kind/<kind>`, which
                      // the footer links and the sitemap carries. A combination
                      // filter is a view of it, not another page.
                      rel="nofollow"
                      data-selected={active}
                      aria-description={active ? t('browse.removeFilter') : undefined}
                      title={t(facet.descriptionKey)}
                      className={className}
                    >
                      {content}
                    </LocaleLink>
                  )}
                </li>
              )
            })}
          </ul>
        </section>

        {(['category', 'topic'] as const).map((key) => {
          const isCategory = key === 'category'
          const options = isCategory ? facets.categories : facets.topics
          const selected = isCategory ? activeCategories : activeTopics
          const facet = isCategory ? 'categories' : 'topics'
          const full = !canAddFacetValue(facet, selected.size)
          return (
            <section key={key}>
              <h2 className="text-sm font-medium">{t(`browse.${key}`)}</h2>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {options.map((option) => {
                  const active = selected.has(option.id)
                  const unavailable = !active && full
                  const className = cn(
                    'inline-flex min-h-9 max-w-full items-center gap-1 rounded-full px-2 py-1 text-xs',
                    active
                      ? 'material-face-primary font-medium text-brand-foreground'
                      : unavailable ? 'cursor-not-allowed text-muted-foreground' : 'material-face',
                  )
                  const content = (
                    <>
                      {isCategory ? (
                        <CategoryIcon id={option.id} className="size-3.5 shrink-0" weight={active ? 'fill' : 'regular'} />
                      ) : null}
                      {t(option.labelKey)}
                      {active && !isCategory ? <CloseIcon className="size-3 shrink-0" weight="bold" /> : null}
                    </>
                  )
                  return (
                    <li key={option.id} className="min-w-0 max-w-full">
                      {unavailable ? (
                        <span
                          aria-disabled="true"
                          title={t('browse.facetLimit', { limit: FACET_VALUE_LIMITS[facet] })}
                          className={className}
                        >
                          {content}
                        </span>
                      ) : (
                        <LocaleLink
                          to={toggleFilterPath(params, key, option.id)}
                          preventScrollReset
                          rel="nofollow"
                          data-selected={active}
                          aria-description={active ? t('browse.removeFilter') : undefined}
                          className={className}
                        >
                          {content}
                        </LocaleLink>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}

        <LocaleLink
          to={toggleFilterPath(params, 'verified', 'true')}
          preventScrollReset
          rel="nofollow"
          data-selected={verified}
          aria-description={verified ? t('browse.removeFilter') : undefined}
          className={cn(
            'flex min-h-10 items-center gap-2 rounded-xl px-2.5 text-sm',
            verified ? 'material-face-primary font-medium text-brand-foreground' : 'material-face',
          )}
        >
          <VerifiedIcon className="size-4 shrink-0" weight="fill" />
          {t('browse.verifiedOnly')}
          {verified ? <CloseIcon className="ml-auto size-3.5 shrink-0" weight="bold" /> : null}
        </LocaleLink>
      </div>
    </aside>
  )
}
