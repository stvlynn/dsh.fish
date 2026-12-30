import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, request, type HubState, type WriteOutcome } from './api.js'
import { DownloadIcon, SpinnerIcon, TrashIcon } from './Icons.js'
import type { HubTranslate } from './locale.js'

export type Inventory = ReturnType<typeof useInventory>

/** A profile has one lockfile. Keep the buttons, open README and both lists in sync. */
export function useInventory(tab: 'browse' | 'installed' | 'account', t: HubTranslate) {
  const [state, setState] = useState<HubState>()
  const [readError, setReadError] = useState<string>()
  const [writeError, setWriteError] = useState<string>()
  const [busyId, setBusyId] = useState<string>()
  const [approvalId, setApprovalId] = useState<string>()
  const [outcome, setOutcome] = useState<WriteOutcome>()
  const current = useRef<AbortController | undefined>(undefined)
  const writing = useRef(false)

  const refresh = useCallback(async () => {
    current.current?.abort()
    const controller = new AbortController()
    current.current = controller
    try {
      const next = await request<HubState>('/state', undefined, controller.signal)
      if (controller.signal.aborted) return
      setState(next)
      setReadError(undefined)
    } catch (error) {
      if (!controller.signal.aborted) setReadError(describe(error, t))
    }
  }, [t])

  useEffect(() => {
    if (tab !== 'account' && !writing.current) void refresh()
  }, [tab, refresh])
  useEffect(() => () => current.current?.abort(), [])

  async function write(id: string, remove: boolean, allowBuildScripts = false) {
    if (writing.current || !state || readError || (allowBuildScripts && id !== approvalId)) return
    writing.current = true
    current.current?.abort()
    setBusyId(id)
    setWriteError(undefined)
    setApprovalId(undefined)
    setOutcome(undefined)
    try {
      const result = await request<WriteOutcome>(
        remove ? '/remove' : '/install',
        remove ? { artifactId: id } : { artifactId: id, allowBuildScripts },
      )
      setOutcome(result)
      await refresh()
    } catch (error) {
      if (!remove && !allowBuildScripts && error instanceof ApiError && error.code === 'BUILD_ALLOWANCE_REQUIRED') {
        setApprovalId(id)
      } else {
        setWriteError(describe(error, t))
      }
    } finally {
      writing.current = false
      setBusyId(undefined)
    }
  }

  return {
    state, refresh, write, readError, writeError, busyId, outcome, approvalId,
    cancelApproval: () => { setApprovalId(undefined) },
  }
}

export function describe(error: unknown, t: HubTranslate): string {
  return error instanceof ApiError ? error.message : t('error.generic')
}

interface Props {
  inventory: Inventory
  t: HubTranslate
}

export function InventoryNotice({ inventory, t }: Props): React.JSX.Element {
  const { readError, writeError, approvalId, outcome } = inventory
  const cancel = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (approvalId) cancel.current?.focus()
  }, [approvalId])
  return (
    <>
      {readError && (
        <div className="dshFish__error" role="alert">
          {readError}{' '}
          <button type="button" className="dshFish__button" onClick={() => void inventory.refresh()}>
            {t('action.retry')}
          </button>
        </div>
      )}
      {writeError && <p className="dshFish__error" role="alert">{writeError}</p>}
      {approvalId && (
        <div className="dshFish__approval">
          <p role="alert"><strong>{approvalId}</strong> {t('plan.buildRefused')}</p>
          <button ref={cancel} type="button" className="dshFish__button" onClick={inventory.cancelApproval}>
            {t('plan.cancel')}
          </button>
          <button
            type="button"
            className="dshFish__button dshFish__button--primary"
            disabled={Boolean(readError)}
            onClick={() => void inventory.write(approvalId, false, true)}
          >
            {t('plan.allowBuild')}
          </button>
        </div>
      )}
      {outcome?.restartRequired && <p className="dshFish__notice" role="status">{t('restart.required')}</p>}
      {outcome?.credentialsNeeded?.length ? (
        <p className="dshFish__notice" role="status">
          {t('install.credentials', { keys: outcome.credentialsNeeded.join(', ') })}
        </p>
      ) : null}
    </>
  )
}

export function InstallButton({ inventory, t, id }: Props & { id: string }): React.JSX.Element {
  const installed = inventory.state?.installed.some((item) => item.artifactId === id)
  const busy = inventory.busyId === id
  const Icon = busy ? SpinnerIcon : installed ? TrashIcon : DownloadIcon
  const label = installed
    ? t(busy ? 'browse.uninstalling' : 'browse.uninstall')
    : t(busy ? 'browse.installing' : 'browse.install')
  return (
    <button
      className={installed
        ? 'dshFish__buttonQuiet dshFish__button--destructive'
        : 'dshFish__button dshFish__button--primary'}
      type="button"
      aria-busy={busy}
      disabled={!inventory.state || Boolean(inventory.readError || inventory.busyId || inventory.approvalId)}
      onClick={() => void inventory.write(id, Boolean(installed))}
    >
      <Icon size={14} />
      <span>{label}</span>
    </button>
  )
}
