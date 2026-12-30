import { useState } from 'react'
import type { InstalledItem } from './api.js'
import { InstallButton, InventoryNotice, type Inventory } from './Inventory.js'
import { detectLocale, type HubLocaleKey, type HubTranslate } from './locale.js'
import { ReadmeModal } from './ReadmeModal.js'

export function InstalledTab({ t, inventory }: { t: HubTranslate; inventory: Inventory }): React.JSX.Element {
  const [selected, setSelected] = useState<InstalledItem>()
  const items = inventory.state?.installed
  const locale = detectLocale()

  return (
    <div className="dshFish__panelBody">
      {!selected && <InventoryNotice inventory={inventory} t={t} />}
      {items?.length === 0 && <p className="dshFish__empty" role="status">{t('installed.empty')}</p>}
      <ul className="dshFish__list">
        {items?.map((item) => (
          <li className="dshFish__card" key={item.artifactId}>
            <div className="dshFish__cardHead">
              <button type="button" className="dshFish__cardName" aria-haspopup="dialog" onClick={() => setSelected(item)}>
                {item.artifactId}
              </button>
              <span className="dshFish__tag dshFish__tag--kind">{t(`kind.${item.kind}` as HubLocaleKey)}</span>
            </div>
            <div className="dshFish__cardFoot">
              <span className="dshFish__meta">
                {t('installed.at', { date: new Date(item.installedAt).toLocaleDateString(locale) })}
              </span>
              <div className="dshFish__cardActions">
                <InstallButton id={item.artifactId} inventory={inventory} t={t} />
              </div>
            </div>
          </li>
        ))}
      </ul>
      {selected && (
        <ReadmeModal
          item={{ id: selected.artifactId, displayName: selected.artifactId, kind: selected.kind }}
          inventory={inventory}
          locale={locale}
          onClose={() => setSelected(undefined)}
          t={t}
        />
      )}
    </div>
  )
}
