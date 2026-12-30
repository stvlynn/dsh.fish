import { lazy, Suspense, useEffect, useState } from 'react'
import { SignInIcon } from '@/shared/ui/icon'
import { useT } from '@/shared/config/i18n'
import { LocaleLink } from '@/shared/ui/locale-link'

const SessionMenu = lazy(() => import('./session-menu'))

/**
 * Anonymous documents can link to sign-in immediately. Load the session
 * client only for a possible session or when another tab could have signed
 * the reader in since the document was rendered.
 */
export function AccountMenu({ hasSessionCookie }: { hasSessionCookie: boolean }) {
  const t = useT()
  const [resumed, setResumed] = useState(false)
  const checkSession = hasSessionCookie || resumed

  useEffect(() => {
    if (checkSession) return
    // A fresh navigation can reuse anonymous HTML cached before OAuth set
    // the HttpOnly cookie. A cache hit has a body but no bytes on the wire.
    const navigation = performance.getEntriesByType('navigation')[0] as
      | PerformanceNavigationTiming
      | undefined
    if (navigation?.transferSize === 0 && navigation.encodedBodySize > 0) {
      setResumed(true)
      return
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible') setResumed(true)
    }
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setResumed(true)
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pageshow', onPageShow)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [checkSession])

  const signedOut = (
    <LocaleLink
      to="/sign-in"
      aria-label={t('nav.signIn')}
      className="press hit-area material-face inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full px-2.5 text-sm font-medium sm:px-3.5"
    >
      <SignInIcon className="size-4" weight="bold" />
      {/* Icon-only on a phone, where the bar has no room for the word. */}
      <span className="hidden sm:inline">{t('nav.signIn')}</span>
    </LocaleLink>
  )
  if (!checkSession) return signedOut

  const pending = hasSessionCookie ? (
    <span className="material-well size-9 shrink-0 rounded-full" />
  ) : signedOut
  return (
    <Suspense fallback={pending}>
      <SessionMenu signedOut={signedOut} pending={pending} />
    </Suspense>
  )
}
