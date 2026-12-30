import { EmptyState } from '@/shared/ui/empty-state'
import { ArtifactCard } from '@/entities/artifact/ui/artifact-card'
import type { CardData } from '@/entities/artifact'
import { useT } from '@/shared/config/i18n'
import { LocaleLink } from '@/shared/ui/locale-link'
import { BrowseIcon, SubmitIcon } from '@/shared/ui/icon'

/**
 * The result grid. Empty state is a real state, not a blank area: it says what
 * happened and offers the two ways forward.
 */
export function CatalogGrid({ artifacts }: { artifacts: readonly CardData[] }) {
  const t = useT()

  if (artifacts.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border px-4 py-[clamp(1rem,7vh,4rem)]">
        <EmptyState scene="spyglass" size="page">
          <p role="status" className="font-display text-2xl text-foreground">{t('browse.empty')}</p>
        </EmptyState>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          <LocaleLink
            to="/browse"
            className="press inline-flex min-h-11 items-center gap-1.5 material-face rounded-full px-4 py-2 text-sm font-medium hover:border-border-strong"
          >
            <BrowseIcon className="size-4" weight="bold" />
            {t('browse.clearFilters')}
          </LocaleLink>
          <LocaleLink
            to="/submit"
            className="press inline-flex min-h-11 items-center gap-1.5 material-face-primary rounded-full px-4 py-2 text-sm font-medium text-brand-foreground"
          >
            <SubmitIcon className="size-4" weight="bold" />
            {t('nav.submit')}
          </LocaleLink>
        </div>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-4">
      {artifacts.map((artifact) => (
        <ArtifactCard key={artifact.id} artifact={artifact} />
      ))}
    </div>
  )
}
