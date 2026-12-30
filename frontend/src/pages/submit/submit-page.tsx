import { useState } from 'react'
import type { Route } from './+types/submit-page'
import { hubContext } from '@/shared/api/hub-context'
import { ARTIFACT_KINDS, kindLabelKey, type ArtifactKind } from '@/entities/artifact/model/types'
import { useSession } from '@/shared/api/auth-client'
import { KindIcon } from '@/entities/artifact/ui/kind-icon'
import { requireLocale, translate, useT } from '@/shared/config/i18n'
import { LocaleLink } from '@/shared/ui/locale-link'
import { breadcrumbLd, errorMeta, pageMeta } from '@/shared/lib/seo'
import {
  ApprovedIcon,
  ErrorIcon,
  ForwardIcon,
  PendingIcon,
  SignInIcon,
  SubmitIcon,
} from '@/shared/ui/icon'

/**
 * Indexable even though the form itself needs an account: "how do I publish a
 * DeepSeek Harness plugin" is a question people search, and this page is the
 * answer to it. Only the form behind it is gated, not the explanation.
 */
export function meta({ loaderData, params }: Route.MetaArgs): Route.MetaDescriptors {
  if (!loaderData) return errorMeta(params.locale)
  const { origin, locale } = loaderData
  return pageMeta({
    origin,
    locale,
    path: '/submit',
    title: `${translate(locale, 'submit.title')} — ${translate(locale, 'app.name')}`,
    description: translate(locale, 'submit.body'),
    jsonLd: [
      breadcrumbLd(origin, locale, [
        { name: translate(locale, 'app.name'), path: '/' },
        { name: translate(locale, 'submit.title'), path: '/submit' },
      ]),
    ],
  })
}

export function loader({ context, params }: Route.LoaderArgs) {
  return {
    locale: requireLocale(params.locale),
    origin: context.get(hubContext).container.config.baseUrl,
  }
}

type Outcome = { kind: 'submitting' } | { kind: 'approved'; artifactId: string } | { kind: 'pending' } | { kind: 'error'; message: string }

/**
 * Publishing entry point.
 *
 * The form takes a source, not a description: the registry re-reads the real
 * manifest, so a submitter cannot hand-write catalog fields that the crawler
 * would not itself have produced.
 */
export default function SubmitPage() {
  const t = useT()
  const { data: session, isPending } = useSession()
  if (isPending) return <Frame>{t('common.loading')}</Frame>

  if (!session?.user) {
    return (
      <Frame>
        <p className="text-muted-foreground">{t('submit.signInRequired')}</p>
        <LocaleLink
          to="/sign-in?redirect=%2Fsubmit"
          className="press mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground"
        >
          <SignInIcon className="size-4" weight="bold" />
          {t('nav.signIn')}
        </LocaleLink>
      </Frame>
    )
  }

  return <SubmissionForm key={session.user.id} />
}

function SubmissionForm() {
  const t = useT()
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const busy = outcome?.kind === 'submitting'
  const canSubmit = outcome === null || outcome.kind === 'error'
  // An `<option>` cannot carry a glyph, so the chosen kind's mark is tracked and
  // drawn inside the field instead. The select stays the source of truth.
  const [kind, setKind] = useState<ArtifactKind>(ARTIFACT_KINDS[0])

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!canSubmit) return
    const form = new FormData(event.currentTarget)
    setOutcome({ kind: 'submitting' })
    try {
      const response = await fetch('/api/v1/submissions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          kind: form.get('kind'),
          sourceSpec: form.get('sourceSpec'),
          note: form.get('note') || undefined,
        }),
      })
      const body = (await response.json()) as
        | { status: 'approved' | 'pending'; artifactId?: string }
        | { error: { message: string } }

      if (!response.ok || 'error' in body) {
        setOutcome({
          kind: 'error',
          message: 'error' in body ? body.error.message : t('common.error'),
        })
        return
      }
      setOutcome(
        body.status === 'approved' && body.artifactId
          ? { kind: 'approved', artifactId: body.artifactId }
          : { kind: 'pending' },
      )
    } catch {
      setOutcome({ kind: 'error', message: t('common.error') })
    }
  }

  return (
    <Frame>
      <p className="text-sm leading-relaxed text-muted-foreground">{t('submit.body')}</p>

      <form
        onSubmit={onSubmit}
        onChange={() => { if (!busy) setOutcome(null) }}
        aria-busy={busy}
        className="mt-6 text-left"
      >
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          <label className="block">
            <span className="text-sm font-medium">{t('submit.kind')}</span>
            <span className="relative mt-1.5 block">
              <KindIcon
                kind={kind}
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                weight="regular"
              />
              <select
                name="kind"
                required
                value={kind}
                onChange={(event) => setKind(event.currentTarget.value as ArtifactKind)}
                className="h-11 w-full rounded-xl border border-border bg-card pl-9 pr-3 text-base sm:text-sm"
              >
                {ARTIFACT_KINDS.map((option) => (
                  <option key={option} value={option}>
                    {t(kindLabelKey(option))}
                  </option>
                ))}
              </select>
            </span>
          </label>

          <label className="block">
            <span className="text-sm font-medium">{t('submit.source')}</span>
            <input
              name="sourceSpec"
              required
              placeholder={t('submit.sourcePlaceholder')}
              className="mt-1.5 h-11 w-full rounded-xl border border-border bg-card px-3.5 font-mono text-base sm:text-sm transition-colors focus:border-border-strong"
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium">{t('submit.note')}</span>
            <textarea
              name="note"
              rows={3}
              maxLength={1000}
              className="mt-1.5 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-base sm:text-sm transition-colors focus:border-border-strong"
            />
          </label>

          <button
            type="submit"
            disabled={!canSubmit}
            className="press inline-flex min-h-11 w-full px-3 py-2 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            <SubmitIcon className="size-4" weight="bold" />
            {t(busy ? 'common.loading' : 'submit.action')}
          </button>
        </fieldset>
      </form>

      {outcome && outcome.kind !== 'submitting' ? (
        <div role="status" className="mt-6 rounded-xl border border-border bg-card p-4 text-sm">
          {/* Three outcomes, three marks. The glyph is what a reader takes in
              first, so accepted, queued and refused are told apart before the
              sentence beside them is read. */}
          {outcome.kind === 'approved' ? (
            <>
              <p className="flex items-center gap-1.5 font-medium text-primary">
                <ApprovedIcon className="size-4 shrink-0" weight="fill" />
                {t('submit.approved')}
              </p>
              <LocaleLink
                to={`/a/${outcome.artifactId}`}
                className="mt-1 inline-flex items-center gap-1.5 text-primary underline"
              >
                {outcome.artifactId}
                <ForwardIcon className="size-3.5 shrink-0" weight="bold" />
              </LocaleLink>
            </>
          ) : outcome.kind === 'pending' ? (
            <p className="flex items-center gap-1.5">
              <PendingIcon className="size-4 shrink-0 text-muted-foreground" />
              {t('submit.pending')}
            </p>
          ) : (
            <p className="flex items-center gap-1.5 text-destructive">
              <ErrorIcon className="size-4 shrink-0" weight="bold" />
              {outcome.message}
            </p>
          )}
        </div>
      ) : null}
    </Frame>
  )
}

function Frame({ children }: { children: React.ReactNode }) {
  const t = useT()
  return (
    <div className="mx-auto max-w-lg px-4 py-8 [overflow-wrap:anywhere] sm:px-6 sm:py-14">
      <h1 className="mb-3 font-display text-3xl tracking-tight sm:text-4xl">{t('submit.title')}</h1>
      {children}
    </div>
  )
}
