import { useNavigate } from 'react-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useDismiss } from '@/shared/lib/hooks/use-dismiss'
import { IconSwap } from '@/shared/ui/icon-swap'
import { LocaleLink, LocaleNavLink, useLocalePath } from '@/shared/ui/locale-link'
import { AccountMenu } from '@/features/account-menu'
import { CatalogSearchPalette } from '@/features/catalog-search'
import { LocaleSwitcher } from '@/features/locale-switcher'
import { useT } from '@/shared/config/i18n'
import { NAV, SOCIAL } from '@/shared/ui/site-links'
import { writeThemeCookie } from '@/shared/lib/theme'
import { cn } from '@/shared/lib/utils'
import {
  CloseIcon,
  DarkThemeIcon,
  DashboardIcon,
  LightThemeIcon,
  MenuIcon,
  SearchIcon,
} from '@/shared/ui/icon'

export function SiteHeader({ hasSessionCookie }: { hasSessionCookie: boolean }) {
  const t = useT()
  const navigate = useNavigate()
  const localePath = useLocalePath()
  const [overlay, setOverlay] = useState<'menu' | 'search' | null>(null)
  const mobileOpen = overlay === 'menu'
  const header = useRef<HTMLElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const dismiss = useCallback(() => setOverlay(null), [])
  useDismiss(mobileOpen, dismiss, header)

  useEffect(() => {
    const wide = window.matchMedia('(min-width: 48rem)')
    const onResize = () => {
      if (wide.matches) setOverlay((current) => current === 'menu' ? null : current)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.isComposing || event.repeat || event.defaultPrevented) return
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOverlay((current) => current === 'search' ? null : 'search')
      }
    }
    wide.addEventListener('change', onResize)
    window.addEventListener('keydown', onKey)
    return () => {
      wide.removeEventListener('change', onResize)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  return (
    <header ref={header} className="sticky top-0 z-40 border-b border-border bg-background">
      <div
        className="site-bar mx-auto flex h-16 max-w-6xl items-center gap-2 px-[clamp(.375rem,4vw,1rem)] sm:px-6"
        onClickCapture={(event) => {
          if (mobileOpen && !menuButton.current?.contains(event.target as Node)) dismiss()
        }}
      >
        <LocaleLink to="/" aria-label={t('app.name')} className="flex shrink-0 items-center gap-2 text-xl font-semibold tracking-tight">
          <img
            src="/icons/whale-brand.png"
            alt=""
            width="32"
            height="32"
            className="size-8 object-contain"
            aria-hidden
          />
          {/* The wordmark gives its seat to the controls on a phone; the mark
              alone still says whose site this is. */}
          <span className="hidden min-[384px]:inline md:hidden lg:inline">{t('app.name')}</span>
        </LocaleLink>

        <nav className="ml-4 hidden items-center lg:gap-1 md:flex">
          {NAV.map((entry) => (
            <LocaleNavLink
              key={entry.to}
              to={entry.to}
              className={({ isActive }) =>
                cn(
                  'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-2 text-sm lg:px-3 font-medium transition-colors',
                  isActive
                    ? 'bg-muted text-foreground'
                    : 'text-foreground hover:bg-muted',
                )
              }
            >
              {/* The current destination fills its mark. Colour already says
                  which link is active; the fill says it a second way, for a
                  reader who cannot see the first. */}
              {({ isActive }) => (
                <>
                  <entry.icon className="size-4" weight={isActive ? 'fill' : 'bold'} />
                  {t(entry.key)}
                </>
              )}
            </LocaleNavLink>
          ))}
        </nav>

        {/* Icon-only until there is room for the field: below `xl` the full
            search button would crush its neighbours against the small bar. */}
        <button
          type="button"
          aria-label={t('nav.search')}
          onClick={() => setOverlay('search')}
          className="press hit-area ml-auto grid max-[276px]:hidden size-9 shrink-0 place-items-center rounded-full hover:bg-muted xl:hidden"
        >
          <SearchIcon className="size-4" weight="bold" />
        </button>
        <button
          type="button"
          onClick={() => setOverlay('search')}
          className="press ml-auto hidden h-9 items-center gap-2 material-face rounded-full px-3 text-sm text-muted-foreground xl:flex"
        >
          <SearchIcon className="size-4" weight="bold" />
          {t('nav.search')}
          <kbd className="ml-2 rounded border border-border px-1.5 py-0.5 font-sans text-[10px]">
            &#8984;K
          </kbd>
        </button>

        {SOCIAL.map((entry) => (
          <a
            key={entry.href}
            href={entry.href}
            aria-label={t(entry.key)}
            rel="noreferrer noopener"
            target="_blank"
            className="press hit-area hidden size-9 shrink-0 place-items-center rounded-full transition-colors hover:bg-muted lg:grid"
          >
            <entry.icon className="size-4" weight="bold" />
          </a>
        ))}

        <LocaleSwitcher />

        <ThemeToggle />

        <AccountMenu hasSessionCookie={hasSessionCookie} />

        <button
          ref={menuButton}
          type="button"
          aria-label={t('nav.menu')}
          aria-controls={mobileOpen ? 'mobile-nav' : undefined}
          aria-expanded={mobileOpen}
          onClick={() => setOverlay(mobileOpen ? null : 'menu')}
          className="press hit-area grid size-9 shrink-0 place-items-center rounded-full hover:bg-muted md:hidden"
        >
          <IconSwap swapKey={mobileOpen ? 'close' : 'menu'}>
            {mobileOpen ? (
              <CloseIcon className="size-4" weight="bold" />
            ) : (
              <MenuIcon className="size-4" weight="bold" />
            )}
          </IconSwap>
        </button>
      </div>

      {/* Grows out of the bar it belongs to rather than appearing beside it. */}
      {mobileOpen ? (
        <nav
          id="mobile-nav"
          aria-label={t('nav.menu')}
          onKeyDown={(event) => {
            // The global Escape handler unmounts the focused menu link.
            if (event.key === 'Escape') menuButton.current?.focus()
          }}
          className="overflow-hidden border-t border-border bg-background px-5 md:hidden"
        >
          {/* Destinations only, the two outbound ones labelled because the bar
              has no room to label them. Account actions stay in the avatar menu,
              which is in the bar at every width. */}
          <div className="grid max-h-[calc(100dvh-4.5rem)] gap-x-4 overflow-y-auto overscroll-contain py-2 min-[360px]:grid-cols-2">
          {NAV.map((entry) => (
            <LocaleNavLink
              key={entry.to}
              to={entry.to}
              onClick={dismiss}
              className={({ isActive }) =>
                cn(
                  'flex min-h-11 items-center gap-2.5 text-sm font-medium',
                  isActive ? 'text-foreground' : 'text-muted-foreground',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <entry.icon className="size-4" weight={isActive ? 'fill' : 'bold'} />
                  {t(entry.key)}
                </>
              )}
            </LocaleNavLink>
          ))}
          {SOCIAL.map((entry) => (
            <a
              key={entry.href}
              href={entry.href}
              rel="noreferrer noopener"
              target="_blank"
              onClick={dismiss}
              className="flex min-h-11 items-center gap-2.5 text-sm font-medium text-muted-foreground"
            >
              <entry.icon className="size-4" weight="bold" />
              {t(entry.key)}
            </a>
          ))}
          </div>
        </nav>
      ) : null}

      {overlay === 'search' ? (
        <CatalogSearchPalette
          commands={[...NAV, { to: '/dashboard', key: 'nav.dashboard', icon: DashboardIcon }].map((entry) => ({
            id: entry.to,
            label: t(entry.key),
            icon: entry.icon,
            onSelect: () => navigate(localePath(entry.to)),
          }))}
          onDismiss={dismiss}
        />
      ) : null}
    </header>
  )
}

/**
 * The root loader reads the same theme cookie before first paint.
 */
function ThemeToggle({ className }: { className?: string }) {
  const t = useT()
  // Follow OS changes until a reader explicitly chooses a theme.
  const [dark, setDark] = useState(false)
  useEffect(() => {
    const root = document.documentElement
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = () => setDark(root.classList.contains('dark') || (!root.classList.contains('light') && media.matches))
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  return (
    <button
      type="button"
      aria-label={dark ? t('theme.toLight') : t('theme.toDark')}
      onClick={() => {
        const next = !dark
        setDark(next)
        // Both classes are managed so an explicit light choice can override a
        // dark OS setting, which a lone `.dark` toggle cannot express.
        const root = document.documentElement
        root.classList.toggle('dark', next)
        root.classList.toggle('light', !next)
        writeThemeCookie(next ? 'dark' : 'light')
      }}
      className={cn(
        'press hit-area grid size-9 shrink-0 place-items-center rounded-full hover:bg-muted',
        className,
      )}
    >
      <IconSwap swapKey={dark ? 'sun' : 'moon'}>
        {dark ? (
          <LightThemeIcon className="size-4" weight="bold" />
        ) : (
          <DarkThemeIcon className="size-4" weight="bold" />
        )}
      </IconSwap>
    </button>
  )
}
