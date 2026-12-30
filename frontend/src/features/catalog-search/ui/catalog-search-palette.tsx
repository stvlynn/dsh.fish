import { useState } from 'react'
import { useNavigate } from 'react-router'
import { CommandPalette, type CommandItem } from '@/shared/ui/motion/command-palette'
import { EmptyState } from '@/shared/ui/empty-state'
import { useLocale, useT } from '@/shared/config/i18n'
import { useLocalePath } from '@/shared/ui/locale-link'
import { artifactPath, browseSearchPath, catalogSearchItems } from '../lib/catalog-search-items'
import { useCatalogSearch } from '../lib/use-catalog-search'

export function CatalogSearchPalette({
  commands,
  onDismiss,
}: {
  commands: readonly CommandItem[]
  onDismiss: () => void
}) {
  const t = useT()
  const locale = useLocale()
  const navigate = useNavigate()
  const localePath = useLocalePath()
  const [query, setQuery] = useState('')
  const text = query.trim()
  const { hits, error, pending } = useCatalogSearch(text, locale)

  const items = catalogSearchItems(
    text, commands, hits, t('nav.searchAll', { query: text }),
    (q) => navigate(localePath(browseSearchPath(q))),
    (id) => navigate(localePath(artifactPath(id))),
  )

  return (
    <CommandPalette
      items={items}
      query={query}
      onQueryChange={setQuery}
      onDismiss={onDismiss}
      label={t('nav.search')}
      closeLabel={t('common.close')}
      status={pending ? (
        <p className="py-4">{t('common.loading')}</p>
      ) : text && !hits.length ? (
        <EmptyState scene={error ? 'beacon' : 'spyglass'} size="inline">
          {t(error ? 'common.error' : 'browse.empty')}
        </EmptyState>
      ) : null}
    />
  )
}
