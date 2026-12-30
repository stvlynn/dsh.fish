import { EmptyState } from '@/shared/ui/empty-state'
import { data } from 'react-router'
import type { Route } from './+types/artifact-detail-page'
import { isDomainError } from '@/entities/artifact'
import { hubContext } from '@/shared/api/hub-context'
import { ArtifactReviews } from '@/widgets/artifact-reviews/artifact-reviews'
import { ArtifactAsk, ArtifactAskSuggestions, ArtifactAskToggle } from '@/widgets/artifact-ask'
import { SiteFooter } from '@/widgets/site-footer/site-footer'
import { InstallPanel } from '@/widgets/install-panel/install-panel'
import { ReadmeBadge } from '@/widgets/readme-badge/readme-badge'
import { AuthorCard } from '@/entities/artifact/ui/author-card'
import { KindChip } from '@/entities/artifact/ui/kind-chip'
import { KindIcon } from '@/entities/artifact/ui/kind-icon'
import { CategoryIcon } from '@/entities/artifact/ui/category-icon'
import { GradeBadge } from '@/entities/artifact/ui/grade-badge'
import { MaintenanceChip } from '@/entities/artifact/ui/maintenance-chip'
import { VelocityIndicator } from '@/entities/artifact/ui/velocity-indicator'
import { artifactLd } from '@/entities/artifact/lib/artifact-ld'
import { kindLabelKey, kindPluralKey } from '@/entities/artifact/model/types'
import {
  CommitIcon,
  DownloadsIcon,
  ExternalLinkIcon,
  HomeIcon,
  InstallsIcon,
  LicenseIcon,
  NextPageIcon,
  ScoreIcon,
  StarsIcon,
  UpdatedIcon,
  VerifiedIcon,
  WarningIcon,
  type Icon,
} from '@/shared/ui/icon'
import { isLocale, LOCALE_CODES, requireLocale, translate, useLocale, useT } from '@/shared/config/i18n'
import { OG_IMAGE } from '@/shared/config/site'
import { LocaleLink } from '@/shared/ui/locale-link'
import { Markdown } from '@/shared/ui/markdown'
import { artifactSearchTitle, breadcrumbLd, errorMeta, pageMeta } from '@/shared/lib/seo'
import { relativeTime } from '@/shared/lib/format'
import { AnimatedNumber } from '@/shared/ui/animated-number'

/**
 * A plugin page, which is the page this whole site exists to get indexed.
 *
 * The catalog row keeps the upstream README as its source of truth. A generated
 * translation is selected for this route's locale whenever that body is still
 * stored, including the previous completed version while a replacement runs.
 * The rest of the page frame is localized from the checked-in message catalogs.
 */
export function meta({ loaderData, params, location }: Route.MetaArgs): Route.MetaDescriptors {
  // A 404 renders the error boundary, so loaderData is absent there.
  if (!loaderData) return errorMeta(params.locale)

  const { artifact, plan, reviews, origin, locale, indexLocales } = loaderData
  const localeIndexable = indexLocales.includes(locale)
  const kindName = translate(locale, kindLabelKey(artifact.kind))

  return pageMeta({
    origin,
    locale,
    // Deliberately without `?profile=`: previewing the plan for another profile
    // is the same document, and every one of them must fold into this URL.
    path: `/a/${artifact.id}`,
    markdownParams: new URLSearchParams(location.search),
    // A per-artifact social card drawn from the catalog row, served by the
    // `/a/<id>/og.png` route, instead of the site-wide default card.
    image: { ...OG_IMAGE, path: `/a/${artifact.id}/og.png`, alt: artifact.displayName },
    title: artifactSearchTitle(locale, artifact.displayName, artifact.summary),
    description: translate(locale, 'seo.artifact.description', {
      summary: artifact.summary,
      kind: kindName,
    }),
    index: localeIndexable,
    availableLocales: indexLocales,
    type: 'article',
    jsonLd: localeIndexable ? [
      artifactLd(
        origin,
        locale,
        artifact,
        plan.manualCommands,
        reviews.summary.count > 0 && reviews.summary.average !== null
          ? { average: reviews.summary.average, count: reviews.summary.count }
          : undefined,
      ),
      breadcrumbLd(origin, locale, [
        { name: translate(locale, 'app.name'), path: '/' },
        {
          name: translate(locale, kindPluralKey(artifact.kind)),
          path: `/kind/${artifact.kind}`,
        },
        { name: artifact.displayName, path: `/a/${artifact.id}` },
      ]),
    ] : [],
  })
}

export async function loader({ context, params, request }: Route.LoaderArgs) {
  const locale = requireLocale(params.locale)
  const { container } = context.get(hubContext)
  const profile = new URL(request.url).searchParams.get('profile') ?? undefined

  const preview = await container.useCases.getArtifactDetail
    .preview(params.artifactId, locale, profile)
    .catch((error: unknown) => {
      // Temporary storage errors must not tell crawlers to drop a real plugin.
      if (
        isDomainError(error) &&
        (error.code === 'NOT_FOUND' || (error.code === 'INVALID_ARGUMENT' && 'raw' in error.details))
      ) {
        return undefined
      }
      throw error
    })

  if (!preview) {
    throw data({ message: translate(locale, 'notFound.body') }, { status: 404 })
  }

  const { artifact, plan } = preview
  const reviews = await container.useCases.getArtifactReviews.forArtifact(artifact)

  return {
    artifact,
    plan,
    reviews,
    locale,
    now: Date.now(),
    origin: container.config.baseUrl,
    // Match the sitemap even during backfill, when gating is disabled.
    indexLocales: container.config.seoLocaleGating
      ? artifact.availableLocales.filter(isLocale)
      : LOCALE_CODES,
  }
}

export default function ArtifactDetailPage({ loaderData }: Route.ComponentProps) {
  const { artifact, plan, reviews, now, origin } = loaderData
  const t = useT()
  const locale = useLocale()

  return (
    <ArtifactAsk artifactId={artifact.id} ask={artifact.ask}>
      <div className="@container/detail mx-auto w-full min-w-0 max-w-6xl px-4 py-4 min-[375px]:px-6 sm:py-6">
        {/* A desktop question column can leave the article only tablet width. */}
        <article className="grid min-w-0 grid-cols-1 items-start gap-x-8 gap-y-4 [overflow-wrap:anywhere] @[61rem]/detail:grid-cols-[minmax(0,1fr)_22rem] @[61rem]/detail:grid-rows-[auto_1fr]">
          <header className="min-w-0">
            <div className="mb-3 flex items-center justify-between gap-2">
              <nav aria-label={t('browse.title')} className="min-w-0 text-sm text-muted-foreground">
                <ol className="flex flex-wrap items-center gap-1.5">
                  <li>
                    <LocaleLink
                      to="/"
                      className="inline-flex min-h-9 items-center gap-1.5 transition-colors hover:text-foreground"
                    >
                      <HomeIcon className="size-3.5" />
                      {t('app.name')}
                    </LocaleLink>
                  </li>
                  <li aria-hidden className="flex items-center">
                    <NextPageIcon className="size-3.5 opacity-60" />
                  </li>
                  <li>
                    <LocaleLink
                      to={`/kind/${artifact.kind}`}
                      className="inline-flex min-h-9 items-center gap-1.5 transition-colors hover:text-foreground"
                    >
                      <KindIcon kind={artifact.kind} className="size-3.5" weight="regular" />
                      {t(kindPluralKey(artifact.kind))}
                    </LocaleLink>
                  </li>
                </ol>
              </nav>
              <ArtifactAskToggle />
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h1 className="min-w-0 font-display text-[clamp(1.75rem,5cqi,2.5rem)] leading-tight tracking-tight">
                {artifact.displayName}
              </h1>
              <div className="flex flex-wrap items-center gap-1.5">
                <KindChip kind={artifact.kind} />
                <GradeBadge grade={artifact.grade} className="size-6 text-xs" />
                <MaintenanceChip status={artifact.maintenanceStatus} className="text-xs" />
                {artifact.verified ? (
                  <span
                    title={t('artifact.verifiedTitle')}
                    className="inline-flex items-center gap-1 rounded-full border border-accent bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground"
                  >
                    <VerifiedIcon className="size-3.5" weight="fill" />
                    {t('artifact.verified')}
                  </span>
                ) : null}
                {artifact.deprecated ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-destructive/30 bg-destructive/10 px-2.5 py-0.5 text-xs font-medium text-destructive">
                    <WarningIcon className="size-3.5" weight="bold" />
                    {t('artifact.deprecated')}
                  </span>
                ) : null}
              </div>
            </div>
            <p className="mt-2 max-w-2xl leading-relaxed text-muted-foreground">
              {artifact.summary}
            </p>

            <dl className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-muted-foreground">
              {/* The score always renders — unlike the counted stats, there is
                  no "zero means unknown" case for it. */}
              <Metric icon={ScoreIcon} label={t('artifact.score')} value={artifact.score} />
              {artifact.stats.installs > 0 ? (
                <Metric
                  icon={InstallsIcon}
                  label={t('artifact.installs')}
                  value={artifact.stats.installs}
                />
              ) : null}
              {artifact.stats.stars > 0 ? (
                <Metric icon={StarsIcon} label={t('artifact.stars')} value={artifact.stats.stars} />
              ) : null}
              {artifact.stats.downloads > 0 ? (
                <Metric
                  icon={DownloadsIcon}
                  label={t('artifact.downloads')}
                  value={artifact.stats.downloads}
                />
              ) : null}
              {artifact.starVelocity7d > 0 || artifact.starVelocity30d > 0 ? (
                <div className="flex min-w-0 items-center gap-1.5">
                  <dt className="sr-only">{t('artifact.starVelocity')}</dt>
                  <dd>
                    {artifact.starVelocity7d > 0 ? (
                      <VelocityIndicator count={artifact.starVelocity7d} window="week" />
                    ) : (
                      <VelocityIndicator count={artifact.starVelocity30d} window="month" />
                    )}
                  </dd>
                </div>
              ) : null}
              {artifact.license ? (
                <div className="flex min-w-0 items-center gap-1.5">
                  <dt className="sr-only">{t('artifact.license')}</dt>
                  <dd className="inline-flex min-w-0 items-center gap-1.5">
                    <LicenseIcon className="size-3.5" />
                    {artifact.license}
                  </dd>
                </div>
              ) : null}
              <div className="flex min-w-0 items-center gap-1.5">
                <dt className="sr-only">{t('artifact.updated')}</dt>
                <dd className="inline-flex min-w-0 items-center gap-1.5">
                  <UpdatedIcon className="size-3.5" />
                  {/* A machine-readable date beside the human one: "3 days ago" is
                      unparseable, and freshness is a real ranking input here. */}
                  <time dateTime={artifact.updatedAt} title={t('artifact.updated')}>
                    {relativeTime(artifact.updatedAt, now, locale)}
                  </time>
                </dd>
              </div>
              {/* Scan provenance: which exact commit this row describes, so a
                  reader can diff what the registry indexed against what the
                  repository serves now. */}
              {artifact.sourceCommitSha ? (
                <div className="flex min-w-0 items-center gap-1.5">
                  <dt className="sr-only">{t('artifact.indexedCommit')}</dt>
                  <dd className="inline-flex min-w-0 items-center gap-1.5" title={t('artifact.indexedCommit')}>
                    <CommitIcon className="size-3.5" />
                    {artifact.sourceCommitUrl ? (
                      <a
                        href={artifact.sourceCommitUrl}
                        target="_blank"
                        rel="noreferrer noopener ugc"
                        className="font-mono text-xs underline decoration-border underline-offset-2 transition-colors hover:text-foreground"
                      >
                        {artifact.sourceCommitSha.slice(0, 7)}
                      </a>
                    ) : (
                      <code className="font-mono text-xs">
                        {artifact.sourceCommitSha.slice(0, 7)}
                      </code>
                    )}
                  </dd>
                </div>
              ) : null}
            </dl>

            {artifact.categories.length > 0 ? (
              <>
                <h2 className="sr-only">{t('artifact.categories')}</h2>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {artifact.categories.map((category) => (
                    <li key={category}>
                      <LocaleLink
                        to={`/category/${category}`}
                        className="press material-face inline-flex min-h-8 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium"
                      >
                        <CategoryIcon id={category} className="size-3.5" />
                        {t(`category.${category}`)}
                      </LocaleLink>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}

            {artifact.keywords.length > 0 ? (
              <details className="mt-1 text-sm text-muted-foreground">
                <summary className="w-fit cursor-pointer py-2 text-[13px] hover:text-foreground">
                  {t('artifact.keywords')}
                </summary>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {artifact.keywords.slice(0, 12).map((keyword, index) => (
                    <li key={`${keyword}-${index}`}>
                      <LocaleLink
                        to={`/browse?q=${encodeURIComponent(keyword)}`}
                        rel="nofollow"
                        className="inline-flex min-h-8 items-center rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground hover:text-foreground"
                      >
                        {keyword}
                      </LocaleLink>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {artifact.author ? <AuthorCard author={artifact.author} className="me-auto" /> : null}
              <a
                href={artifact.sourceUrl}
                target="_blank"
                rel="noreferrer noopener ugc"
                className="press material-face inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-medium"
              >
                {t('artifact.source')}
                <ExternalLinkIcon className="size-4 shrink-0 text-muted-foreground" weight="bold" />
              </a>
              <a
                href="#hub_install"
                className="press material-face-primary inline-flex min-h-10 items-center justify-center rounded-full px-4 text-sm font-semibold text-brand-foreground @[61rem]/detail:hidden"
              >
                {t('artifact.install')}
              </a>
            </div>
          </header>

          <section id="readme" className="material-groove-t min-w-0 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold tracking-tight">{t('artifact.readme')}</h2>
              {artifact.readmeMachineTranslated ? (
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                  {t('artifact.readmeMachineTranslated')}
                </span>
              ) : null}
            </div>
            {artifact.readmeMarkdown ? (
              // The bases are what a relative path inside the readme resolves
              // against — the readme was written against its own repository, not
              // against this page. See `Markdown` for why rendering a crawled
              // readme is safe.
              <Markdown
                source={artifact.readmeMarkdown}
                docBase={artifact.sourceDocBase}
                assetBase={artifact.sourceAssetBase}
                className="mt-3"
              />
            ) : (
              <EmptyState scene="book" size="panel">
                <p>{t('artifact.noReadme')}</p>
              </EmptyState>
            )}
          </section>

          <div className="grid min-w-0 gap-3 @[61rem]/detail:col-start-2 @[61rem]/detail:row-start-1 @[61rem]/detail:row-span-2">
            <InstallPanel artifact={artifact} plan={plan} />
            <ArtifactAskSuggestions artifactId={artifact.id} />
            <ReadmeBadge artifact={artifact} origin={origin} />
            <ArtifactReviews reviews={reviews} now={now} />
          </div>
        </article>
      </div>
      <SiteFooter />
    </ArtifactAsk>
  )
}

/**
 * One counted fact about the artifact.
 *
 * The same glyphs a catalog card uses for the same numbers, so a reader who
 * learned "star means stars" in the grid does not relearn it here.
 */
function Metric({ icon: Icon, label, value }: { icon: Icon; label: string; value: number }) {
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <dt className="sr-only">{label}</dt>
      <dd className="inline-flex min-w-0 items-center gap-1.5">
        <Icon className="size-3.5" />
        <span className="font-medium tabular-nums text-foreground">
          <AnimatedNumber value={value} />
        </span>{' '}
        <span aria-hidden>{label}</span>
      </dd>
    </div>
  )
}
