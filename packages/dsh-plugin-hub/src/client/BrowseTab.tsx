import { useEffect, useId, useRef, useState } from 'react'
import { catalogQuery, request, type CatalogItem } from './api.js'
import { CloseIcon, ExpandIcon, ExternalLinkIcon, KindIcon, SearchIcon, SpinnerIcon, VerifiedIcon } from './Icons.js'
import { describe, InstallButton, InventoryNotice, type Inventory } from './Inventory.js'
import { detectLocale, type HubLocaleKey, type HubTranslate } from './locale.js'
import { ReadmeModal } from './ReadmeModal.js'

const KINDS = ['bundle', 'profile', 'skill', 'agent-preset'] as const

export function BrowseTab({ t, inventory }: { t: HubTranslate; inventory: Inventory }): React.JSX.Element {
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState('')
  const [search, setSearch] = useState({ query: '', kind: '' })
  const [results, setResults] = useState<{ total: number; items: CatalogItem[] }>()
  const [error, setError] = useState<string>()
  const [selectedItem, setSelectedItem] = useState<CatalogItem>()
  const input = useRef<HTMLInputElement>(null)
  const inputId = useId()
  const locale = detectLocale()

  useEffect(() => {
    const controller = new AbortController()
    const path = catalogQuery(search.query, search.kind, locale)
    setResults(undefined)
    setError(undefined)
    request<{ total: number; items: CatalogItem[] }>(path, undefined, controller.signal).then(
      (next) => { if (!controller.signal.aborted) setResults(next) },
      (failure: unknown) => { if (!controller.signal.aborted) setError(describe(failure, t)) },
    )
    return () => controller.abort()
  }, [search, locale, t])

  const reset = () => {
    setKind('')
    setQuery('')
    setSearch({ query: '', kind: '' })
    input.current?.focus()
  }
  const loading = !results && !error
  const filtered = Boolean(search.query.trim() || search.kind)

  return (
    <div className="dshFish__panelBody">
      <form
        role="search"
        className="dshFish__search"
        onSubmit={(event) => {
          event.preventDefault()
          setSearch({ query, kind })
        }}
      >
        <label className="dshFish__srOnly" htmlFor={inputId}>{t('search.label')}</label>
        <div className="dshFish__field">
          <button className="dshFish__fieldAction" type="submit" aria-label={t('search.submit')} title={t('search.submit')}>
            <SearchIcon size={17} />
          </button>
          <input
            id={inputId}
            ref={input}
            className="dshFish__input"
            type="search"
            value={query}
            placeholder={t('search.placeholder')}
            onChange={(event) => { setQuery(event.target.value) }}
          />
          {(filtered || query) && (
            <button className="dshFish__fieldAction" type="button" onClick={reset} aria-label={t('search.clear')} title={t('search.clear')}>
              <CloseIcon />
            </button>
          )}
        </div>
        <div className="dshFish__filter">
          <select
            className="dshFish__select"
            value={kind}
            aria-label={t('kind.all')}
            onChange={(event) => {
              setKind(event.target.value)
              setSearch({ query, kind: event.target.value })
            }}
          >
            <option value="">{t('kind.all')}</option>
            {KINDS.map((value) => <option key={value} value={value}>{t(`kind.${value}`)}</option>)}
          </select>
          <ExpandIcon />
        </div>
      </form>

      {!selectedItem && <InventoryNotice inventory={inventory} t={t} />}
      {error && (
        <div className="dshFish__error" role="alert">
          {error}{' '}
          <button type="button" className="dshFish__button" onClick={() => setSearch({ query, kind })}>
            {t('action.retry')}
          </button>
        </div>
      )}
      {loading && <p className="dshFish__empty" role="status"><SpinnerIcon /> {t('search.loading')}</p>}
      {results && (
        <p role="status" className={!results.items.length ? 'dshFish__empty' : filtered || results.total > results.items.length ? 'dshFish__count' : 'dshFish__srOnly'}>
          {!results.items.length ? t('browse.empty') : results.items.length < results.total
            ? t('search.partial', { count: results.items.length, total: results.total })
            : t('search.count', { count: results.items.length })}
        </p>
      )}

      <ul className="dshFish__list" aria-busy={loading}>
        {results?.items.map((item) => {
          const kindLabel = t(`kind.${item.kind}` as HubLocaleKey)
          const summary = item.summary.trim()
          const repeated = [item.displayName, kindLabel, item.id].some(
            (label) => label.toLowerCase() === summary.replace(/[.。]+$/, '').toLowerCase(),
          )
          return (
            <li className="dshFish__card" key={item.id}>
              <div className="dshFish__cardHead">
                <button type="button" className="dshFish__cardName" aria-haspopup="dialog" onClick={() => setSelectedItem(item)}>
                  <KindIcon kind={item.kind} />
                  <span className="dshFish__identity">
                    <span>{item.displayName}</span>
                    <span aria-hidden="true" className="dshFish__kindLabel">{kindLabel}</span>
                  </span>
                </button>
                {item.verified && (
                  <span role="img" aria-label={t('browse.verified')} title={t('browse.verified')} className="dshFish__seal">
                    <VerifiedIcon size={16} />
                  </span>
                )}
                <span className="dshFish__srOnly">{kindLabel}</span>
                {item.deprecated && <span className="dshFish__tag dshFish__tag--deprecated">{t('browse.deprecated')}</span>}
              </div>
              {summary && !repeated && <p className="dshFish__cardSummary">{summary}</p>}
              <div className="dshFish__cardFoot">
                {item.installs > 0 && <span className="dshFish__meta">{t('browse.installs', { count: item.installs })}</span>}
                {item.sourceUrl && (
                  <a className="dshFish__link dshFish__link--source" href={item.sourceUrl} target="_blank" rel="noreferrer noopener">
                    <span>{t('browse.source')}</span>
                    <ExternalLinkIcon size={12} />
                  </a>
                )}
                <div className="dshFish__cardActions">
                  <InstallButton id={item.id} inventory={inventory} t={t} />
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      {selectedItem && (
        <ReadmeModal item={selectedItem} locale={locale} inventory={inventory} onClose={() => setSelectedItem(undefined)} t={t} />
      )}
    </div>
  )
}
