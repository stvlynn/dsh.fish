import { ArticleBody } from '@/shared/ui/article-body'
import { EmptyState } from '@/shared/ui/empty-state'
import { useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '@/shared/lib/utils'
import { LocaleNavLink } from '@/shared/ui/locale-link'
import { useT } from '@/shared/config/i18n'
import { KindIcon } from '@/entities/artifact/ui/kind-icon'
import { CloseIcon, MenuIcon, SearchIcon } from '@/shared/ui/icon'
import type { DocsNavNode, DocsTocItem } from '../model/types'

/**
 * In-column docs chrome: sidebar, optional TOC, mobile menu.
 *
 * Lives beside `SiteHeader`, never instead of it. Search here filters this
 * tree; the header palette remains catalog search.
 */
export function DocsShell({
  nav,
  toc,
  currentUrl,
  children,
}: {
  nav: readonly DocsNavNode[]
  toc: readonly DocsTocItem[]
  currentUrl: string
  children: React.ReactNode
}) {
  const t = useT()
  const [menuOpen, setMenuOpen] = useState(false)
  const [query, setQuery] = useState('')
  const dialogRef = useRef<HTMLDialogElement>(null)
  const filtered = useMemo(() => filterNav(nav, query), [nav, query])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!menuOpen || !dialog) return

    // Native modality supplies inert background content and Escape handling.
    // Crossing the desktop breakpoint also releases the mobile scroll lock.
    const wide = window.matchMedia('(min-width: 64rem)')
    const close = () => setMenuOpen(false)
    if (wide.matches) {
      close()
      return
    }
    const previousOverflow = document.body.style.overflow
    dialog.showModal()
    document.body.style.overflow = 'hidden'
    wide.addEventListener('change', close)
    return () => {
      wide.removeEventListener('change', close)
      if (dialog.open) dialog.close()
      document.body.style.overflow = previousOverflow
    }
  }, [menuOpen])

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 [overflow-wrap:anywhere] sm:px-6 sm:py-10 lg:flex-row lg:gap-8">
      <aside className="hidden min-w-0 lg:block lg:w-56 lg:shrink-0 [@media(scripting:none)]:block">
        <input id="docs-contents" type="checkbox" aria-controls="docs-tree" className="peer sr-only lg:hidden" />
        <label
          htmlFor="docs-contents"
          className="material-face inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-medium peer-focus-visible:outline-2 lg:hidden"
        >
          <MenuIcon className="size-4 shrink-0" weight="bold" />
          {t('docs.menu')}
        </label>
        <div
          id="docs-tree"
          className="hidden peer-checked:block lg:block lg:[@media(min-height:26rem)]:sticky lg:top-20 lg:max-h-[max(8rem,calc(100dvh-6rem))] lg:overflow-y-auto lg:overscroll-contain lg:p-1"
        >
          <DocsSearch query={query} onQueryChange={setQuery} />
          <DocsNav nav={filtered} currentUrl={currentUrl} />
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <button
          type="button"
          className="press material-face mb-3 inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium lg:hidden [@media(scripting:none)]:hidden"
          aria-expanded={menuOpen}
          aria-controls="docs-mobile-nav"
          aria-haspopup="dialog"
          onClick={() => setMenuOpen(true)}
        >
          <MenuIcon className="size-4 shrink-0" weight="bold" />
          {t('docs.menu')}
        </button>

        <dialog
          ref={dialogRef}
          id="docs-mobile-nav"
          aria-label={t('docs.menu')}
          className="material-panel rounded-continuous-xl fixed inset-y-2 left-2 m-0 h-[calc(100dvh-1rem)] max-h-none w-[min(20rem,calc(100vw-1rem))] max-w-none overflow-y-auto overscroll-contain p-0 backdrop:bg-foreground/20"
          onCancel={() => setMenuOpen(false)}
          onClick={(event) => {
            if (event.target === event.currentTarget) setMenuOpen(false)
          }}
          onKeyDown={(event) => {
            // Keep reverse tabbing inside the sheet when the browser would
            // otherwise move focus into its toolbar.
            if (event.key !== 'Tab' || !event.shiftKey) return
            const dialog = event.currentTarget
            const controls = dialog.querySelectorAll<HTMLElement>('input, button, nav a')
            if (event.target !== controls[0]) return
            event.preventDefault()
            controls[controls.length - 1]?.focus()
          }}
        >
          {menuOpen ? (
            <div className="min-h-full px-3 pb-3">
              <div className="material-groove-b [@media(min-height:16rem)]:sticky top-0 z-10 mb-2 flex items-center gap-2 bg-[var(--panel-face-from)] py-3">
                <button
                  type="button"
                  className="press material-face order-last grid size-11 shrink-0 place-items-center rounded-full"
                  aria-label={t('common.close')}
                  onClick={() => setMenuOpen(false)}
                >
                  <CloseIcon className="size-4" weight="bold" />
                </button>
                <DocsSearch query={query} onQueryChange={setQuery} />
              </div>
              <DocsNav nav={filtered} currentUrl={currentUrl} onNavigate={() => setMenuOpen(false)} />
            </div>
          ) : null}
        </dialog>
        <ArticleBody toc={toc}>{children}</ArticleBody>
      </div>
    </div>
  )
}

function DocsSearch({
  query,
  onQueryChange,
}: {
  query: string
  onQueryChange: (value: string) => void
}) {
  const t = useT()
  return (
    <label className="relative block min-w-0 flex-1 lg:mb-4 [@media(scripting:none)]:hidden">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder={t('docs.search.placeholder')}
        aria-label={t('docs.search.placeholder')}
        autoComplete="off"
        className="material-field h-11 w-full rounded-lg pr-3 pl-9 text-base lg:text-sm"
      />
    </label>
  )
}

function DocsNav({
  nav,
  currentUrl,
  onNavigate,
}: {
  nav: readonly DocsNavNode[]
  currentUrl: string
  onNavigate?: () => void
}) {
  const t = useT()
  if (nav.length === 0) {
    return (
      <EmptyState scene="spyglass" size="inline">
        <p>{t('docs.search.empty')}</p>
      </EmptyState>
    )
  }

  return (
    <nav aria-label={t('docs.menu')} className="flex flex-col gap-0.5">
      {nav.map((node, index) => {
        if (node.type === 'separator') {
          return (
            <p
              key={`sep-${node.titleKey}-${index}`}
              className="mt-5 mb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase first:mt-0"
            >
              {t(node.titleKey)}
            </p>
          )
        }
        const active = node.url === currentUrl
        return (
          <LocaleNavLink
            key={node.url}
            to={node.url}
            end
            onClick={onNavigate}
            className={cn(
              'flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm lg:min-h-9',
              active
                ? 'material-thumb font-medium text-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {node.kind ? (
              <KindIcon kind={node.kind} className="size-4 shrink-0" weight={active ? 'fill' : 'bold'} />
            ) : null}
            {node.title}
          </LocaleNavLink>
        )
      })}
    </nav>
  )
}

function filterNav(nav: readonly DocsNavNode[], query: string): readonly DocsNavNode[] {
  const needle = query.trim().toLowerCase()
  if (needle === '') return nav

  const out: DocsNavNode[] = []
  let pendingSeparator: DocsNavNode | undefined
  for (const node of nav) {
    if (node.type === 'separator') {
      pendingSeparator = node
      continue
    }
    if (
      node.title.toLowerCase().includes(needle) ||
      (node.kind !== undefined && node.kind.includes(needle))
    ) {
      if (pendingSeparator !== undefined) {
        out.push(pendingSeparator)
        pendingSeparator = undefined
      }
      out.push(node)
    }
  }
  return out
}
