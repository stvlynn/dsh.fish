import { ARTIFACT_KINDS, CATEGORIES, TOPICS, kindPluralKey } from '@/entities/artifact/model/types'
import { KindIcon } from '@/entities/artifact/ui/kind-icon'
import { CategoryIcon } from '@/entities/artifact/ui/category-icon'
import { useT } from '@/shared/config/i18n'
import { LocaleLink } from '@/shared/ui/locale-link'
import { NAV, EXTERNAL } from '@/shared/ui/site-links'
import { NextPageIcon } from '@/shared/ui/icon'
import { useId, type ReactNode } from 'react'

const footerLink = 'inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground sm:pointer-fine:min-h-9'

/** Keep every collection crawlable, including links in folded groups. */
export function SiteFooter() {
  const t = useT()

  return (
    <footer className="material-groove-t">
      <div className="mx-auto max-w-6xl px-5 py-4 sm:px-6 sm:py-8">
        <div className="grid sm:grid-cols-2 sm:gap-8 lg:grid-cols-4">
          <FooterGroup label={t('browse.kind')}>
            <ul className="sm:mt-2">
              {ARTIFACT_KINDS.map((kind) => (
                <li key={kind}>
                  <FooterLink to={`/kind/${kind}`}>
                    <KindIcon kind={kind} className="size-4 shrink-0" weight="regular" />
                    {t(kindPluralKey(kind))}
                  </FooterLink>
                </li>
              ))}
            </ul>
          </FooterGroup>

          <FooterGroup label={t('browse.topic')}>
            <ul className="sm:mt-2">
              {TOPICS.map((topic) => (
                <li key={topic.id}>
                  <FooterLink to={`/for/${topic.id}`}>{t(topic.labelKey)}</FooterLink>
                </li>
              ))}
            </ul>
          </FooterGroup>

          <FooterGroup label={t('browse.category')}>
            <ul className="flex flex-wrap gap-x-5 sm:mt-2">
              {CATEGORIES.map((category) => (
                <li key={category.id}>
                  <FooterLink to={`/category/${category.id}`}>
                    <CategoryIcon id={category.id} className="size-4 shrink-0" />
                    {t(category.labelKey)}
                  </FooterLink>
                </li>
              ))}
            </ul>
          </FooterGroup>

          <FooterGroup label={t('app.name')}>
            <ul className="sm:mt-2">
              {NAV.map((entry) => (
                <li key={entry.to}>
                  <FooterLink to={entry.to}>
                    <entry.icon className="size-4 shrink-0" />
                    {t(entry.key)}
                  </FooterLink>
                </li>
              ))}
              {EXTERNAL.map((entry) => (
                <li key={entry.href}>
                  <a
                    href={entry.href}
                    className={footerLink}
                    rel="noreferrer noopener"
                    target="_blank"
                  >
                    <entry.icon className="size-4 shrink-0" />
                    {t(entry.key)}
                  </a>
                </li>
              ))}
            </ul>
          </FooterGroup>
        </div>
      </div>
    </footer>
  )
}

function FooterLink({ to, children }: { to: string; children: ReactNode }) {
  return <LocaleLink to={to} className={footerLink}>{children}</LocaleLink>
}

function FooterGroup({ label, children }: { label: string; children: ReactNode }) {
  const id = useId()
  return (
    <nav aria-labelledby={id + '-title'} className="min-w-0 max-sm:not-last:material-groove-b">
      <input type="checkbox" className="peer sr-only sm:hidden" id={id} aria-controls={id + '-list'} />
      <h2
        id={id + '-title'}
        className="material-text text-sm font-semibold peer-checked:[&_svg]:rotate-90 peer-focus-visible:outline-2"
      >
        <label
          htmlFor={id}
          className="flex min-h-12 cursor-pointer items-center justify-between sm:pointer-events-none sm:min-h-0"
        >
          {label}
          <NextPageIcon className="size-4 shrink-0 sm:hidden" />
        </label>
      </h2>
      <div id={id + '-list'} className="hidden pb-3 peer-checked:block sm:block sm:pb-0">
        {children}
      </div>
    </nav>
  )
}
