import { DownloadsIcon, StarsIcon, VerifiedIcon, WarningIcon } from '@/shared/ui/icon'
import type { CardData } from '../model/card-data'
import { kindLabelKey } from '../model/types'
import { KindIcon } from './kind-icon'
import { GradeBadge } from './grade-badge'
import { MaintenanceChip } from './maintenance-chip'
import { VelocityIndicator } from './velocity-indicator'
import { ArtifactOgBackdrop } from './artifact-og-backdrop'
import { useT } from '@/shared/config/i18n'
import { LocaleLink } from '@/shared/ui/locale-link'
import { AnimatedNumber } from '@/shared/ui/animated-number'

/** Some upstream summaries repeat the package name or type verbatim. Keep the source DTO intact. */
function distinctSummary(artifact: CardData, kind: string) {
  const summary = artifact.summary.trim()
  const text = summary.replace(/[.。]+$/, '').toLowerCase()
  return text && ![artifact.displayName, artifact.id, kind].some((value) => value.trim().toLowerCase() === text)
    ? summary
    : undefined
}

/** A single link covers the tile, including the space between facts. */
export function ArtifactCard({ artifact }: { artifact: CardData }) {
  const t = useT()
  const kind = t(kindLabelKey(artifact.kind))
  const summary = distinctSummary(artifact, kind)
  const { stars, downloads } = artifact.stats
  const author = artifact.author?.name

  return (
    <article
      data-artifact-id={artifact.id}
      data-kind={artifact.kind}
      className="catalog-card @container material-panel rounded-continuous-2xl group relative isolate min-w-0 overflow-hidden focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring"
    >
      {artifact.ogImageUrl ? <ArtifactOgBackdrop src={artifact.ogImageUrl} /> : null}
      <LocaleLink
        to={`/a/${artifact.id}`}
        aria-label={artifact.displayName}
        className="relative flex h-full flex-col gap-3.5 px-3.5 pt-4 pb-3.5 @[20rem]:px-5 @[20rem]:pt-5 focus-visible:outline-none"
      >
        <div className="flex items-center gap-2 @[20rem]:gap-3">
          <span title={kind} className="material-kbd rounded-continuous-lg grid size-9 @[20rem]:size-10 shrink-0 place-items-center text-foreground">
            <KindIcon kind={artifact.kind} className="size-[1.375rem]" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h3
                title={artifact.displayName}
                className="material-text line-clamp-2 text-base @[20rem]:text-[1.0625rem] font-semibold leading-tight tracking-[-.02em] [overflow-wrap:anywhere]"
              >
                {artifact.displayName}
              </h3>
              {artifact.verified && (
                <span role="img" aria-label={t('artifact.verified')} title={t('artifact.verifiedTitle')} className="shrink-0 text-brand">
                  <VerifiedIcon className="size-4" weight="fill" />
                </span>
              )}
            </div>
            {author && author !== artifact.displayName && (
              <p className="mt-0.5 truncate text-[13px] text-muted-foreground" title={author}>{author}</p>
            )}
          </div>
          <GradeBadge grade={artifact.grade} />
        </div>
        {summary && (
          <p title={summary} className="line-clamp-2 text-sm leading-[1.55] text-muted-foreground [overflow-wrap:anywhere]">
            {summary}
          </p>
        )}
        <div className="material-groove-t mt-auto flex flex-wrap items-center gap-x-2 gap-y-1.5 pt-3 text-xs text-muted-foreground">
          <span className="font-medium">{kind}</span>
          <MaintenanceChip status={artifact.maintenanceStatus} compact />
          {artifact.deprecated && (
            <span className="inline-flex items-center gap-1 font-medium text-destructive">
              <WarningIcon className="size-3.5 shrink-0" weight="bold" />
              {t('artifact.deprecated')}
            </span>
          )}
          {(stars > 0 || downloads > 0 || artifact.starVelocity7d > 0) && (
            <span className="ml-auto inline-flex min-w-0 flex-wrap items-center justify-end gap-x-3 gap-y-1">
              {stars > 0 && <Stat icon={<StarsIcon className="size-3.5" />} label={t('artifact.stars')} value={stars} />}
              {artifact.starVelocity7d > 0 && <VelocityIndicator count={artifact.starVelocity7d} window="week" />}
              {downloads > 0 && <Stat icon={<DownloadsIcon className="size-3.5" />} label={t('artifact.downloads')} value={downloads} />}
            </span>
          )}
        </div>
      </LocaleLink>
    </article>
  )
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <span title={label} className="inline-flex items-center gap-1 tabular-nums">
      {icon}
      <AnimatedNumber value={value} />
      <span className="sr-only"> {label}</span>
    </span>
  )
}
