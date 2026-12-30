/**
 * The dsh.fish market page, hosted in the harness's main column.
 *
 * This is the same surface the Settings section renders, given the room a
 * storefront needs: a full-width header, a top-level tab bar, and the three
 * panels at the main column's width instead of a settings page's 760px.
 *
 * The panels themselves are imported, not reimplemented. `BrowseTab`,
 * `InstalledTab` and `AccountTab` are the components the Settings section
 * already renders, and both surfaces write through the same host routes, so an
 * install started here and one started in Settings are the same install. What
 * this file owns is only the chrome: the frame, the tab switch, and the
 * "back to conversation" affordance that a settings modal provides for free by
 * having a Close button.
 *
 * @module @dsh-fish/hub/client/market
 */

import { useCallback, useEffect, useId, useRef, useState } from 'react'

import { AccountTab } from './AccountTab.js'
import { BrowseTab } from './BrowseTab.js'
import { InstalledTab } from './InstalledTab.js'
import { CloseIcon, ProfileIcon, StorefrontIcon } from './Icons.js'
import type { HubTranslate } from './locale.js'
import { useInventory } from './Inventory.js'

type TabId = 'browse' | 'installed' | 'account'

const TAB_IDS: readonly TabId[] = ['browse', 'installed', 'account']

/** Props the main slot's renderer supplies to a keyed panel occupant. */
export interface MarketPageProps {
  /** Locale-bound translate for this plugin's dictionary. */
  readonly t: HubTranslate
  /**
   * Return to the conversation. The layout's panel selection is the shell's
   * state, so leaving the page is a callback rather than a link: only the
   * composition knows what "back" means.
   */
  readonly onClose?: () => void
}

/**
 * Render the market: tab bar, page header, and the selected panel.
 *
 * @param props - the translate function and an optional close affordance.
 * @returns the market page.
 */
export function MarketPage({ t, onClose }: MarketPageProps): React.JSX.Element {
  const tabsId = useId()
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const [activeId, setActiveId] = useState<TabId>('browse')
  const [visitedIds, setVisitedIds] = useState<ReadonlySet<TabId>>(() => new Set(['browse']))
  const inventory = useInventory(activeId, t)
  const profile = inventory.state?.profile

  // A panel mounts on first visit and stays mounted afterwards: the catalog
  // keeps its search and the Installed list keeps its scroll position when the
  // reader switches tabs, which is what every storefront does.
  useEffect(() => {
    setVisitedIds((previous) => {
      if (previous.has(activeId)) return previous
      return new Set([...previous, activeId])
    })
  }, [activeId])

  const selectTab = useCallback((next: TabId) => {
    setActiveId(next)
  }, [])

  const onTabKeyDown = useCallback((event: React.KeyboardEvent<HTMLDivElement>) => {
    const index = TAB_IDS.indexOf(activeId)
    let nextIndex: number | undefined
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TAB_IDS.length
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TAB_IDS.length) % TAB_IDS.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = TAB_IDS.length - 1
    if (nextIndex === undefined) return
    event.preventDefault()
    const next = TAB_IDS[nextIndex]
    if (next === undefined) return
    setActiveId(next)
    tabRefs.current[nextIndex]?.focus()
  }, [activeId])

  const heading = (id: TabId): string => {
    if (id === 'browse') return t('market.browse.title')
    if (id === 'installed') return t('market.installed.title')
    return t('market.account.title')
  }

  return (
    <section className="dshFishMarket">
      <div className="dshFishMarket__bar">
        <header className="dshFishMarket__header">
          <div className="dshFishMarket__identity">
            <StorefrontIcon size={23} />
            <h1 className="dshFishMarket__title">{t('market.title')}</h1>
          </div>
          {profile && (
            <span className="dshFishMarket__profile" title={t('intro', { profile })}>
              <ProfileIcon />
              <span aria-hidden="true">{profile}</span>
              <span className="dshFish__srOnly">{t('intro', { profile })}</span>
            </span>
          )}
          {onClose !== undefined && (
            <button className="dshFishMarket__close" type="button" onClick={onClose} aria-label={t('market.close')} title={t('market.close')}>
              <CloseIcon size={18} />
            </button>
          )}
        </header>

        <div className="dshFishMarket__tabsRow">
          <div
            className="dshFishMarket__tabs"
            role="tablist"
            aria-label={t('tabs.aria')}
            onKeyDown={onTabKeyDown}
          >
            {TAB_IDS.map((id, index) => {
              const selected = id === activeId
              return (
                <button
                  key={id}
                  ref={(element) => {
                    tabRefs.current[index] = element
                  }}
                  id={`${tabsId}-tab-${id}`}
                  className={
                    selected
                      ? 'dshFishMarket__tab dshFishMarket__tab--active'
                      : 'dshFishMarket__tab'
                  }
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`${tabsId}-panel-${id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => {
                    selectTab(id)
                  }}
                >
                  {t(`market.tab.${id}` as 'market.tab.browse')}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="dshFishMarket__body">
        <h2 className="dshFish__srOnly">{heading(activeId)}</h2>

        {TAB_IDS.map((id) =>
          visitedIds.has(id) ? (
            <div
              key={id}
              id={`${tabsId}-panel-${id}`}
              role="tabpanel"
              aria-labelledby={`${tabsId}-tab-${id}`}
              hidden={id !== activeId}
              className="dshFishMarket__panel"
            >
              {id === 'browse' && <BrowseTab t={t} inventory={inventory} />}
              {id === 'installed' && <InstalledTab t={t} inventory={inventory} />}
              {id === 'account' && <AccountTab t={t} />}
            </div>
          ) : null,
        )}
      </div>
    </section>
  )
}
