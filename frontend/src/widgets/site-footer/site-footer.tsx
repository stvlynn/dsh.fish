import { ARTIFACT_KINDS, CATEGORIES, TOPICS, kindPluralKey } from '@/entities/artifact/model/types'
import { KindIcon } from '@/entities/artifact/ui/kind-icon'
import { CategoryIcon } from '@/entities/artifact/ui/category-icon'
import { useT } from '@/shared/config/i18n'
import { LocaleLink } from '@/shared/ui/locale-link'
import { NAV, EXTERNAL } from '@/shared/ui/site-links'
import { NextPageIcon } from '@/shared/ui/icon'
import { useId, type ReactNode } from 'react'

/**
 * The footer, and the site's internal link graph.
 *
 * Every type and every category gets a real link to its own indexable path.
 * Without this the collection pages are reachable only from a query-string
 * filter, which is to say reachable by a reader and effectively not by a
 * crawler: a page nothing links to is a page nothing ranks. Eighteen links in a
 * footer is unremarkable for a directory, and it is the cheapest way to make
 * every landing page one hop from every other page on the site.
 */
export function SiteFooter() {
  const t = useT()

  return (
    <footer className="border-t border-border">
      <div className="mx-auto max-w-6xl px-5 py-6 sm:px-6 sm:py-10">
        <div className="grid sm:grid-cols-2 sm:gap-8 lg:grid-cols-4">
          <FooterGroup label={t('browse.kind')}>
            <ul className="mt-3 space-y-1.5">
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
            <ul className="mt-3 space-y-1.5">
              {TOPICS.map((topic) => (
                <li key={topic.id}>
                  <FooterLink to={`/for/${topic.id}`}>{t(topic.labelKey)}</FooterLink>
                </li>
              ))}
            </ul>
          </FooterGroup>

          <FooterGroup label={t('browse.category')}>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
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
            <ul className="mt-3 space-y-1.5">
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
                    className="inline-flex min-h-9 items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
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

/**
 * One footer destination.
 *
 * `min-h-9` rather than a bare line of text: eighteen links stacked at their
 * line height give a thumb nothing to aim at, and the taller row is also what
 * gives each glyph room to sit beside its label.
 */
function FooterLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <LocaleLink
      to={to}
      className="inline-flex min-h-9 items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
    >
      {children}
    </LocaleLink>
  )
}

/** Keep every anchor in the initial document. Only small viewports fold the lists. */
function FooterGroup({ label, children }: { label: string; children: ReactNode }) {
  const id = useId()
  return (
    <nav aria-label={label} className="min-w-0 border-b border-border last:border-0 sm:border-0">
      <input type="checkbox" className="peer sr-only sm:hidden" id={id} aria-controls={id + '-list'} />
      <label
        htmlFor={id}
        className="flex min-h-12 cursor-pointer items-center justify-between text-sm font-medium peer-checked:[&>svg]:rotate-90 peer-focus-visible:outline-2 sm:hidden"
      >
        {label}
        <NextPageIcon className="size-4" />
      </label>
      <h2 className="hidden text-sm font-medium sm:block">{label}</h2>
      <div id={id + '-list'} className="hidden pb-3 peer-checked:block sm:block sm:pb-0">
        {children}
      </div>
    </nav>
  )
}
