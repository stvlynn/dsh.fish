import { useSearchParams } from 'react-router'
import type { Route } from './+types/sign-in-page'
import { hubContext } from '@/shared/api/hub-context'
import { authClient } from '@/shared/api/auth-client'
import { requireLocale, translate, useT } from '@/shared/config/i18n'
import { errorMeta, pageMeta } from '@/shared/lib/seo'
import { GithubIcon } from '@/shared/ui/icon'

/**
 * Never indexed: an account page has nothing a search result should lead to.
 * `follow` still applies, so the links out of it are not dead ends.
 */
export function meta({ loaderData, params }: Route.MetaArgs): Route.MetaDescriptors {
  if (!loaderData) return errorMeta(params.locale)
  const { origin, locale } = loaderData
  return pageMeta({
    origin,
    locale,
    path: '/sign-in',
    title: `${translate(locale, 'auth.signInTitle')} — ${translate(locale, 'app.name')}`,
    description: translate(locale, 'auth.signInSubtitle'),
    index: false,
  })
}

export function loader({ context, params }: Route.LoaderArgs) {
  return {
    locale: requireLocale(params.locale),
    origin: context.get(hubContext).container.config.baseUrl,
  }
}

export default function SignInPage() {
  const t = useT()
  const [params] = useSearchParams()
  const redirect = params.get('redirect') ?? '/dashboard'

  return (
    <div className="mx-auto grid min-h-[60svh] max-w-sm content-center px-4 py-6 [overflow-wrap:anywhere]">
      <div className="material-panel rounded-continuous-xl p-5 text-center sm:p-7">
        <h1 className="font-display text-3xl tracking-tight">{t('auth.signInTitle')}</h1>
        <button
          type="button"
          onClick={() => void authClient.signIn.social({ provider: 'github', callbackURL: redirect })}
          className="press material-face-primary mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-brand-foreground"
        >
          <GithubIcon className="size-4 shrink-0" weight="fill" />
          {t('auth.withGithub')}
        </button>
      </div>
    </div>
  )
}
