import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { detailQuery, request, type ArtifactDetail, type CatalogItem } from './api.js'
import { CloseIcon, ExternalLinkIcon, SpinnerIcon, VerifiedIcon } from './Icons.js'
import type { HubLocaleKey, HubTranslate } from './locale.js'
import { InstallButton, InventoryNotice, type Inventory } from './Inventory.js'
import { MarkdownView } from './MarkdownView.js'

export interface ReadmeModalProps {
  item: Pick<CatalogItem, 'id' | 'kind' | 'displayName'> & Partial<CatalogItem>
  locale: string
  inventory: Inventory
  onClose: () => void
  t: HubTranslate
}

export function ReadmeModal({ item, locale, inventory, onClose, t }: ReadmeModalProps): React.JSX.Element {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [detail, setDetail] = useState<ArtifactDetail>()
  const [error, setError] = useState(false)

  useLayoutEffect(() => {
    const node = dialog.current!
    node.showModal()
    node.querySelector<HTMLButtonElement>('.dshFish__modalClose')?.focus()
    return () => node.close()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setDetail(undefined)
    setError(false)
    request<ArtifactDetail>(detailQuery(item.id, locale), undefined, controller.signal).then(
      (result) => { if (!controller.signal.aborted) setDetail(result) },
      () => { if (!controller.signal.aborted) setError(true) },
    )
    return () => controller.abort()
  }, [item.id, locale])

  const source = detail?.sourceUrl ?? item.sourceUrl
  const installs = detail?.stats?.installs ?? item.installs
  const currentDisplayName = detail?.displayName ?? item.displayName
  const currentSummary = detail?.summary ?? item.summary
  const kindKey = `kind.${item.kind}` as HubLocaleKey

  return (
    <dialog
      ref={dialog}
      className="dshFish__modalOverlay"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="dshFish__modal">
        <div className="dshFish__modalHead">
          <div className="dshFish__modalHeadTitle">
            <h3 id={titleId} className="dshFish__modalTitle">
              {currentDisplayName}
            </h3>
            <div className="dshFish__modalBadges">
              <span className="dshFish__tag dshFish__tag--kind">{t(kindKey)}</span>
              {(detail?.verified ?? item.verified) && (
                <span className="dshFish__tag dshFish__tag--verified">
                  <VerifiedIcon size={12} />
                  {t('browse.verified')}
                </span>
              )}
              {(detail?.deprecated ?? item.deprecated) && (
                <span className="dshFish__tag dshFish__tag--deprecated">
                  {t('browse.deprecated')}
                </span>
              )}
              {detail?.readmeMachineTranslated && (
                <span className="dshFish__tag dshFish__tag--ai">
                  {t('modal.translated')}
                </span>
              )}
            </div>
          </div>
          <div className="dshFish__modalHeadActions">
            <InstallButton id={item.id} inventory={inventory} t={t} />
            <button
              type="button"
              className="dshFish__modalClose"
              onClick={onClose}
              aria-label={t('modal.close')}
            >
              <CloseIcon size={16} />
            </button>
          </div>
        </div>

        <div className="dshFish__modalMeta">
          <InventoryNotice inventory={inventory} t={t} />
          {currentSummary && <p className="dshFish__modalSummary">{currentSummary}</p>}
          <div className="dshFish__modalMetaRow">
            {installs !== undefined && installs > 0 && (
              <span className="dshFish__meta">{t('browse.installs', { count: installs })}</span>
            )}
            {detail?.author?.name && (
              <span className="dshFish__meta">
                {t('modal.author', { name: detail.author.name })}
              </span>
            )}
            {detail?.license && (
              <span className="dshFish__meta">
                {t('modal.license', { license: detail.license })}
              </span>
            )}
            {source && (
              <a
                href={source}
                target="_blank"
                rel="noreferrer noopener"
                className="dshFish__link dshFish__link--source"
              >
                <span>{t('modal.source')}</span>
                <ExternalLinkIcon size={11} />
              </a>
            )}
          </div>
        </div>

        <div className="dshFish__modalBody">
          {!detail && !error ? (
            <div className="dshFish__modalLoading">
              <SpinnerIcon size={20} />
              <span>{t('modal.loading')}</span>
            </div>
          ) : error ? (
            <p role="alert" className="dshFish__error">{t('error.generic')}</p>
          ) : detail?.readmeMarkdown ? (
            <MarkdownView
              source={detail.readmeMarkdown}
              docBase={detail.sourceDocBase}
              assetBase={detail.sourceAssetBase}
            />
          ) : (
            <p className="dshFish__empty">{t('modal.noReadme')}</p>
          )}
        </div>
      </div>
    </dialog>
  )
}
