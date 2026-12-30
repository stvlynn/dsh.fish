import { EmptyState } from '@/shared/ui/empty-state'
import { data } from 'react-router'
import type { Route } from './+types/artifact-detail-page'
import { isDomainError } from '@/entities/artifact'
import { hubContext } from '@/shared/api/hub-context'
import { ArtifactReviews } from '@/widgets/artifact-reviews/artifact-reviews'
import { ArtifactAsk, ArtifactAskSuggestions } from '@/widgets/artifact-ask'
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
      <article className="mx-auto w-full min-w-0 max-w-6xl px-4 py-6 min-[375px]:px-6 sm:py-10">
      <header className="border-b border-border pb-6 [overflow-wrap:anywhere] sm:pb-8">
        {/* A visible trail, matching the BreadcrumbList in the head. A crawler
            reads both; a reader arriving from a search result only has this
            one to tell them where in the catalog they landed. */}
        <nav aria-label={t('browse.title')} className="text-sm text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <LocaleLink
                to="/"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
              >
                <HomeIcon className="size-3.5" />
                {t('app.name')}
              </LocaleLink>
            </li>
            {/* A caret rather than a slash: the trail points one step further in,
                and a glyph says that where a punctuation mark only separates. */}
            <li aria-hidden className="flex items-center">
              <NextPageIcon className="size-3.5 opacity-60" />
            </li>
            <li>
              <LocaleLink
                to={`/kind/${artifact.kind}`}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
              >
                <KindIcon kind={artifact.kind} className="size-3.5" weight="regular" />
                {t(kindPluralKey(artifact.kind))}
              </LocaleLink>
            </li>
          </ol>
        </nav>

        <div className="mt-4 grid min-w-0 items-start gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <KindChip kind={artifact.kind} />
              <GradeBadge grade={artifact.grade} className="size-6 text-xs" />
              <MaintenanceChip status={artifact.maintenanceStatus} className="text-xs" />
              {artifact.verified ? (
                <span
                  title={t('artifact.verifiedTitle')}
                  className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary"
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

            <h1 className="mt-4 font-display text-[clamp(1.75rem,5vw,2.5rem)] leading-tight tracking-tight">{artifact.displayName}</h1>
            <p className="mt-2 max-w-2xl leading-relaxed text-muted-foreground sm:text-lg">
              {artifact.summary}
            </p>

            <dl className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm sm:gap-x-6 text-muted-foreground">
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
              {artifact.starVelocity7d > 0 ? (
                <div className="flex min-w-0 items-center gap-1.5">
                  <dt className="sr-only">{t('artifact.starVelocity')}</dt>
                  <dd>
                    <VelocityIndicator count={artifact.starVelocity7d} window="week" />
                  </dd>
                </div>
              ) : artifact.starVelocity30d > 0 ? (
                <div className="flex min-w-0 items-center gap-1.5">
                  <dt className="sr-only">{t('artifact.starVelocity')}</dt>
                  <dd>
                    <VelocityIndicator count={artifact.starVelocity30d} window="month" />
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
                  {t('artifact.updated')}{' '}
                  {/* A machine-readable date beside the human one: "3 days ago" is
                      unparseable, and freshness is a real ranking input here. */}
                  <time dateTime={artifact.updatedAt}>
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
                  <dd className="inline-flex min-w-0 items-center gap-1.5">
                    <CommitIcon className="size-3.5" />
                    {t('artifact.indexedCommit')}{' '}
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
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {artifact.categories.map((category) => (
                    <li key={category}>
                      <LocaleLink
                        to={`/category/${category}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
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
              <details className="mt-2 text-sm text-muted-foreground">
                <summary className="w-fit cursor-pointer py-2 hover:text-foreground">
                  {t('artifact.keywords')}
                </summary>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {artifact.keywords.slice(0, 12).map((keyword, index) => (
                    <li key={`${keyword}-${index}`}>
                      <LocaleLink
                        to={`/browse?q=${encodeURIComponent(keyword)}`}
                        rel="nofollow"
                        className="inline-flex rounded-full border border-dashed border-border px-2.5 py-0.5 text-xs text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
                      >
                        {keyword}
                      </LocaleLink>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            {artifact.author ? <AuthorCard author={artifact.author} /> : null}
            <a
              href={artifact.sourceUrl}
              target="_blank"
              // `ugc`: the source URL is supplied by whoever submitted the row, so
              // the catalog does not pass its own authority to it.
              rel="noreferrer noopener ugc"
              className="press flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium hover:border-border-strong"
            >
              {t('artifact.source')}
              <ExternalLinkIcon className="size-4 text-muted-foreground" weight="bold" />
            </a>
            <a
              href="#hub_install"
              className="press material-face-primary inline-flex min-h-11 items-center justify-center rounded-full px-4 text-sm font-semibold text-brand-foreground lg:hidden"
            >
              {t('artifact.install')}
            </a>
            <ArtifactAskSuggestions artifactId={artifact.id} />
          </div>
        </div>
      </header>

      {/* `min-w-0` is what lets a wide table or fence scroll inside the
          column instead of stretching the grid — grid items default to
          `min-width: auto`, which is the content's intrinsic width. */}
      <div className="grid min-w-0 gap-10 pt-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section id="readme" className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight">{t('artifact.readme')}</h2>
            {artifact.readmeMachineTranslated ? (
              <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-xs text-muted-foreground">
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
              className="mt-5"
            />
          ) : (
            <EmptyState scene="book" size="panel">
              <p>{t('artifact.noReadme')}</p>
            </EmptyState>
          )}
        </section>

        <div className="min-w-0 lg:top-24 lg:self-start lg:[@media(min-height:38rem)]:sticky">
          {/* Install, the README badge, then reviews: rail cards, not a
              section that only appears after the readme. A long readme would
              otherwise bury the comments; sitting here they stay in view with
              the install surface. */}
          <div className="flex flex-col gap-4">
            <InstallPanel artifact={artifact} plan={plan} />
            <ReadmeBadge artifact={artifact} origin={origin} />
            <ArtifactReviews reviews={reviews} now={now} />
          </div>
        </div>
      </div>
      </article>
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
        {label}
      </dd>
    </div>
  )
}
