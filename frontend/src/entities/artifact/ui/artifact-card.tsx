import { DownloadsIcon, StarsIcon, VerifiedIcon, WarningIcon } from '@/shared/ui/icon'
import type { CardData } from '../model/card-data'
import { KindChip } from './kind-chip'
import { GradeBadge } from './grade-badge'
import { MaintenanceChip } from './maintenance-chip'
import { VelocityIndicator } from './velocity-indicator'
import { ArtifactOgBackdrop } from './artifact-og-backdrop'
import { useT } from '@/shared/config/i18n'
import { LocaleLink } from '@/shared/ui/locale-link'
import { AnimatedNumber } from '@/shared/ui/animated-number'

/**
 * One catalog row.
 *
 * The card leads with kind, then name, then the one-line summary — the order a
 * reader scanning a grid actually needs. Stats sit last and only appear when
 * they are non-zero: an npm bundle has downloads and no stars, a GitHub skill
 * has stars and no downloads, and rendering a dead `0 ★` on every card would
 * add noise to every row to serve neither. The grade breaks that rule on
 * purpose: it is always known, so an absent badge would read as "unknown"
 * rather than "zero". Maintenance follows the opposite rule — "active" is the
 * default, so only deviations earn a chip.
 *
 * A GitHub Social preview, when the source has one, is a blurred texture
 * behind the type — never a second copy of the title.
 */
export function ArtifactCard({ artifact }: { artifact: CardData }) {
  const t = useT()

  return (
    <article
      data-artifact-id={artifact.id}
      data-kind={artifact.kind}
      className="group relative isolate flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card p-[clamp(.875rem,2vw,1.25rem)] transition-colors hover:border-border-strong focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring"
    >
      {artifact.ogImageUrl ? <ArtifactOgBackdrop src={artifact.ogImageUrl} /> : null}

      <div className="relative flex h-full flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <KindChip kind={artifact.kind} />
          <span className="flex min-w-0 flex-wrap items-center gap-2">
            <GradeBadge grade={artifact.grade} />
            {artifact.verified ? (
              <span
                title={t('artifact.verifiedTitle')}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary"
              >
                {/* Filled, unlike every other mark on the card: verification is
                    an affirmed state, and it is one of the two places this palette
                    spends its single accent. */}
                <VerifiedIcon className="size-4" weight="fill" />
                {t('artifact.verified')}
              </span>
            ) : null}
          </span>
        </div>

        <h3 className="mt-3 text-lg font-semibold leading-snug tracking-tight [overflow-wrap:anywhere]">
          <LocaleLink
            to={`/a/${artifact.id}`}
            className="after:absolute after:inset-0 after:content-['']"
          >
            <span className="line-clamp-2" title={artifact.displayName}>{artifact.displayName}</span>
          </LocaleLink>
        </h3>

        <p title={artifact.summary} className="mt-1.5 line-clamp-2 text-pretty [overflow-wrap:anywhere] text-sm leading-relaxed text-muted-foreground">
          {artifact.summary}
        </p>

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-5 text-[13px] text-muted-foreground">
          {artifact.author ? (
            <span className="max-w-full truncate font-medium" title={artifact.author.name}>{artifact.author.name}</span>
          ) : null}
          <span className="ml-auto flex flex-wrap items-center gap-3">
            {artifact.stats.stars > 0 ? (
              <Stat
                icon={<StarsIcon className="size-3.5" />}
                label={t('artifact.stars')}
                value={artifact.stats.stars}
              />
            ) : null}
            {artifact.starVelocity7d > 0 ? (
              <VelocityIndicator count={artifact.starVelocity7d} window="week" />
            ) : null}
            {artifact.stats.downloads > 0 ? (
              <Stat
                icon={<DownloadsIcon className="size-3.5" />}
                label={t('artifact.downloads')}
                value={artifact.stats.downloads}
              />
            ) : null}
          </span>
        </div>

        {artifact.maintenanceStatus !== 'active' || artifact.deprecated ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <MaintenanceChip status={artifact.maintenanceStatus} />
            {artifact.deprecated ? (
              <span className="inline-flex w-fit items-center gap-1 rounded-full border border-destructive/30 bg-destructive/10 px-2 py-0.5 text-[11px] font-medium text-destructive">
                <WarningIcon className="size-3" weight="bold" />
                {t('artifact.deprecated')}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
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
