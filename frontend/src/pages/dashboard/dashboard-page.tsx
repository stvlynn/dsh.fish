import { EmptyState } from '@/shared/ui/empty-state'
import { useEffect, useState } from 'react'
import type { Route } from './+types/dashboard-page'
import { hubContext } from '@/shared/api/hub-context'
import { useSession } from '@/shared/api/auth-client'
import { requireLocale, translate, useT } from '@/shared/config/i18n'
import { LocaleLink } from '@/shared/ui/locale-link'
import { errorMeta, pageMeta } from '@/shared/lib/seo'
import { Avatar } from '@/shared/ui/avatar'
import { cn } from '@/shared/lib/utils'
import {
  ApprovedIcon,
  PendingIcon,
  RejectedIcon,
  SignInIcon,
  SubmitIcon,
  type Icon,
} from '@/shared/ui/icon'

/** Someone else's dashboard is not a search result. */
export function meta({ loaderData, params }: Route.MetaArgs): Route.MetaDescriptors {
  if (!loaderData) return errorMeta(params.locale)
  const { origin, locale } = loaderData
  return pageMeta({
    origin,
    locale,
    path: '/dashboard',
    title: `${translate(locale, 'dashboard.title')} — ${translate(locale, 'app.name')}`,
    description: translate(locale, 'dashboard.mySubmissions'),
    index: false,
  })
}

interface SubmissionRow {
  id: string
  kind: string
  status: 'pending' | 'approved' | 'rejected'
  artifactId: string | null
  createdAt: string
}

/**
 * How each review outcome presents itself.
 *
 * A mark and a colour, not a colour alone: in a list where every row looks the
 * same, the shape is what a reader picks out, and it is the half of the signal
 * that survives without colour vision. Only `approved` fills its glyph — it is
 * the one settled, affirmative outcome of the three.
 */
const STATUS: Record<
  SubmissionRow['status'],
  { key: string; icon: Icon; weight: 'regular' | 'bold' | 'fill'; className: string }
> = {
  pending: {
    key: 'dashboard.status.pending',
    icon: PendingIcon,
    weight: 'regular',
    className: 'text-muted-foreground',
  },
  approved: {
    key: 'dashboard.status.approved',
    icon: ApprovedIcon,
    weight: 'fill',
    className: 'text-primary',
  },
  rejected: {
    key: 'dashboard.status.rejected',
    icon: RejectedIcon,
    weight: 'bold',
    className: 'text-destructive',
  },
}

export function loader({ context, params }: Route.LoaderArgs) {
  return {
    locale: requireLocale(params.locale),
    origin: context.get(hubContext).container.config.baseUrl,
  }
}

export default function DashboardPage() {
  const t = useT()
  const { data: session, isPending } = useSession()

  if (isPending) return <Frame>{t('common.loading')}</Frame>

  if (!session?.user) {
    return (
      <Frame>
        <LocaleLink
          to="/sign-in?redirect=%2Fdashboard"
          className="press material-face-primary mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-medium text-brand-foreground"
        >
          <SignInIcon className="size-4" weight="bold" />
          {t('nav.signIn')}
        </LocaleLink>
      </Frame>
    )
  }

  return (
    <Frame identity={{ name: session.user.name || session.user.email, image: session.user.image }}>
      <Submissions key={session.user.id} />
    </Frame>
  )
}

function Submissions() {
  const t = useT()
  const [submissions, setSubmissions] = useState<SubmissionRow[] | 'loading' | 'failed'>('loading')

  useEffect(() => {
    if (submissions !== 'loading') return
    const controller = new AbortController()
    const { signal } = controller
    // Strict Mode can dispose a mount immediately. Let cleanup cancel that
    // read before dispatch so only the current session consumes a response.
    queueMicrotask(() => {
      if (signal.aborted) return
      void fetch('/api/v1/submissions/mine', { signal })
        .then(async (response) => {
          if (!response.ok) throw new Error(`Submission request returned ${response.status}`)
          const { items } = (await response.json()) as { items: SubmissionRow[] }
          if (!Array.isArray(items)) throw new Error('Missing submission list')
          if (!signal.aborted) setSubmissions(items)
        })
        .catch(() => {
          if (!signal.aborted) setSubmissions('failed')
        })
    })
    return () => controller.abort()
  }, [submissions])

  return (
    <section className="mt-6">
      <h2 className="text-sm font-semibold">
        {t('dashboard.mySubmissions')}
      </h2>
      {submissions === 'failed' ? (
        <EmptyState scene="beacon"><p role="alert">
          {t('common.error')}{' '}
          <button type="button" className="press material-face ms-1 min-h-11 rounded-full px-4 text-sm font-medium" onClick={() => setSubmissions('loading')}>
            {t('common.retry')}
          </button>
        </p></EmptyState>
      ) : submissions === 'loading' ? (
        <p className="mt-4 text-sm text-muted-foreground">{t('common.loading')}</p>
      ) : submissions.length === 0 ? (
        <EmptyState scene="boat">
          <p>{t('dashboard.noSubmissions')}</p>
          <LocaleLink to="/submit" className="press material-face-primary inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-medium text-brand-foreground">
            <SubmitIcon className="size-4" weight="bold" />
            {t('nav.submit')}
          </LocaleLink>
        </EmptyState>
      ) : (
        <ul className="material-panel rounded-continuous-xl mt-2 px-4">
          {submissions.map((submission) => (
            <li key={submission.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm not-last:material-groove-b">
              <span className="min-w-0 basis-full font-medium sm:flex-1">
                {submission.artifactId ? (
                  <LocaleLink to={`/a/${submission.artifactId}`} className="hover:underline">
                    {submission.artifactId}
                  </LocaleLink>
                ) : (
                  submission.id.slice(0, 8)
                )}
              </span>
              <SubmissionStatus status={submission.status} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function SubmissionStatus({ status }: { status: SubmissionRow['status'] }) {
  const t = useT()
  const { key, icon: Icon, weight, className } = STATUS[status]
  return (
    <span className={cn('inline-flex max-w-full items-center gap-1.5 text-xs', className)}>
      <Icon className="size-4" weight={weight} />
      {t(key)}
    </span>
  )
}

interface Identity {
  name: string
  image?: string | null
}

/** The page shell. Signed in, the title carries the account it is showing. */
function Frame({ identity, children }: { identity?: Identity; children: React.ReactNode }) {
  const t = useT()
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 [overflow-wrap:anywhere] sm:px-6 sm:py-10">
      <div className="flex items-center gap-3">
        {identity ? <Avatar src={identity.image} name={identity.name} size="lg" /> : null}
        <div className="min-w-0">
          <h1 className="font-display text-3xl tracking-tight sm:text-4xl">{t('dashboard.title')}</h1>
          {identity ? (
            <p className="mt-1 text-sm text-muted-foreground">{identity.name}</p>
          ) : null}
        </div>
      </div>
      {children}
    </div>
  )
}
