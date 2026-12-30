import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { CliIcon, ConfirmIcon, DenyIcon, SecureIcon, SignInIcon } from '@/shared/ui/icon'
import type { Route } from './+types/device-page'
import { hubContext } from '@/shared/api/hub-context'
import { useSession } from '@/shared/api/auth-client'
import { claimDeviceCode, decideDeviceCode } from '@/shared/api/device-grant'
import { requireLocale, translate, useT } from '@/shared/config/i18n'
import { LocaleLink } from '@/shared/ui/locale-link'
import { errorMeta, pageMeta } from '@/shared/lib/seo'

/** Kept in step with `DEVICE_USER_CODE_LENGTH` on the auth configuration. */
const CODE_LENGTH = 8

/** Nothing about an in-flight authorization belongs in a search index. */
export function meta({ loaderData, params }: Route.MetaArgs): Route.MetaDescriptors {
  if (!loaderData) return errorMeta(params.locale)
  const { origin, locale } = loaderData
  return pageMeta({
    origin,
    locale,
    path: '/device',
    title: `${translate(locale, 'device.title')} — ${translate(locale, 'app.name')}`,
    description: translate(locale, 'device.subtitle'),
    index: false,
  })
}

export function loader({ context, params }: Route.LoaderArgs) {
  return {
    locale: requireLocale(params.locale),
    origin: context.get(hubContext).container.config.baseUrl,
  }
}

type Phase = 'entering' | 'claiming' | 'confirming' | 'deciding' | 'approved' | 'denied' | 'invalid' | 'failed'

function entry(value: string): { code: string; phase: Phase } {
  const code = value.replace(/[\s-]/g, '')
  if (!/^\d*$/.test(code) || code.length > CODE_LENGTH) return { code: '', phase: 'invalid' }
  return { code, phase: code.length === CODE_LENGTH ? 'claiming' : 'entering' }
}

/**
 * The human half of the OAuth device grant.
 *
 * A harness on a developer's machine cannot receive an OAuth redirect, so the
 * plugin asks for a short code, prints it, and polls. This page is where the
 * person — already signed in, in a browser they trust — turns that code into a
 * token. `verification_uri_complete` links straight here with the code
 * prefilled.
 *
 * Better Auth binds the pending grant to this session on `GET /device`. The
 * Authorize control is offered only after that claim succeeds; skipping it is
 * `DEVICE_CODE_NOT_CLAIMED`.
 */
export default function DevicePage() {
  const t = useT()
  const [params] = useSearchParams()
  const { data: session, isPending } = useSession()

  const initial = entry(params.get('user_code') ?? '')

  if (isPending) {
    return <Shell>{t('common.loading')}</Shell>
  }

  if (!session?.user) {
    return (
      <Shell>
        <p className="text-muted-foreground">{t('device.signInFirst')}</p>
        <LocaleLink
          to={`/sign-in?redirect=${encodeURIComponent(`/device?user_code=${initial.code}`)}`}
          className="press material-face-primary mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-medium text-brand-foreground"
        >
          <SignInIcon className="size-4" weight="bold" />
          {t('nav.signIn')}
        </LocaleLink>
      </Shell>
    )
  }

  // A new browser session or URL must never inherit a previous consent.
  return (
    <DeviceGrant
      key={`${session.session.id}:${initial.code}:${initial.phase}`}
      initial={initial}
      account={session.user.email || session.user.name}
    />
  )
}

function DeviceGrant({ initial, account }: { initial: ReturnType<typeof entry>; account: string }) {
  const t = useT()
  const [{ code, phase }, setGrant] = useState(initial)
  const claiming = useRef<ReturnType<typeof claimDeviceCode> | null>(null)

  useEffect(() => {
    if (phase !== 'claiming') return
    let current = true
    // Claiming binds a session. Share even an effect replay for this exact entry.
    const request = claiming.current ?? claimDeviceCode(code)
    claiming.current = request
    void request.then(
      (result) => {
        if (!current || claiming.current !== request) return
        if (!result.ok) setGrant({ code, phase: 'invalid' })
        else setGrant({ code, phase: result.status === 'pending' ? 'confirming' : result.status })
      },
      () => {
        if (current && claiming.current === request) setGrant({ code, phase: 'failed' })
      },
    )
    return () => { current = false }
  }, [code, phase])

  function changeCode(value: string) {
    const next = entry(value)
    if (next.code === code && phase === 'claiming') return
    claiming.current = null
    setGrant(next)
  }

  if (phase === 'approved') {
    return (
      <Shell icon={<SecureIcon className="size-6 text-primary" weight="fill" />}>
        <p role="status" className="text-lg font-medium">{t('device.approved')}</p>
      </Shell>
    )
  }

  if (phase === 'denied') {
    return (
      <Shell icon={<DenyIcon className="size-6 text-muted-foreground" />}>
        <p role="status" className="text-lg font-medium">{t('device.denied')}</p>
      </Shell>
    )
  }

  async function decide(approve: boolean) {
    if (phase !== 'confirming') return
    setGrant({ code, phase: 'deciding' })
    try {
      const result = await decideDeviceCode(code, approve)
      setGrant({ code, phase: result.ok ? (approve ? 'approved' : 'denied') : 'invalid' })
    } catch {
      // Retry verifies the grant first in case the previous decision reached the server.
      setGrant({ code, phase: 'failed' })
    }
  }

  const deciding = phase === 'deciding'
  const invalid = phase === 'invalid'
  return (
    <Shell icon={<CliIcon className="size-6 text-primary" />}>
      <div className="mx-auto max-w-xs text-sm text-muted-foreground">
        <p id="device-instruction">{t('device.subtitle')}</p>
        <input
          aria-label={t('device.codeLabel')}
          className="material-field mt-3 h-14 w-full rounded-lg px-1 text-center font-mono text-[clamp(1rem,6vw,1.25rem)] tracking-[0.2em] text-foreground tabular-nums aria-invalid:outline-2 aria-invalid:outline-destructive disabled:opacity-60"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus={code.length === 0}
          value={code}
          aria-invalid={invalid}
          aria-describedby={invalid ? 'device-instruction device-code-error' : 'device-instruction'}
          disabled={deciding}
          onChange={(event) => changeCode(event.currentTarget.value)}
        />
      </div>
      {invalid ? (
        <p id="device-code-error" role="alert" className="mt-3 text-sm text-destructive">{t('device.invalid')}</p>
      ) : null}
      {phase === 'failed' ? (
        <p role="alert" className="mt-3 text-sm">
          {t('common.error')}{' '}
          <button className="press material-face ms-1 min-h-11 rounded-full px-4 font-medium" type="button" onClick={() => changeCode(code)}>
            {t('common.retry')}
          </button>
        </p>
      ) : null}
      {phase === 'claiming' ? (
        <p role="status" className="mt-5 text-sm text-muted-foreground">{t('common.loading')}</p>
      ) : null}
      {phase === 'confirming' || deciding ? (
        <div className="material-groove-t mt-4 pt-4" aria-busy={deciding}>
          <p id="device-account" className="text-sm font-semibold">{account}</p>
          <p id="device-permissions" className="mx-auto mt-1 max-w-sm text-pretty text-sm leading-relaxed text-muted-foreground">
            {t('device.grantExplain')}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {/* The one irreversible choice on the site, so each button names its
                outcome in a mark as well as in a word. */}
            <button
              type="button"
              disabled={deciding}
              onClick={() => void decide(false)}
              className="press material-face inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium disabled:opacity-50"
            >
              <DenyIcon className="size-4" weight="bold" />
              {t('device.deny')}
            </button>
            <button
              type="button"
              disabled={deciding}
              aria-describedby="device-account device-permissions"
              onClick={() => void decide(true)}
              className="press material-face-primary inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-brand-foreground disabled:opacity-50"
            >
              <ConfirmIcon className="size-4" weight="bold" />
              {t('device.approve')}
            </button>
          </div>
        </div>
      ) : null}
    </Shell>
  )
}

function Shell({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
  const t = useT()
  return (
    <div className="mx-auto grid min-h-[60svh] max-w-lg content-center px-4 py-6 text-center [overflow-wrap:anywhere] sm:px-6">
      <div className="material-panel rounded-continuous-xl p-4 sm:p-6">
        {icon ? <div className="mb-2 flex justify-center">{icon}</div> : null}
        <h1 className="font-display text-3xl tracking-tight">{t('device.title')}</h1>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  )
}
