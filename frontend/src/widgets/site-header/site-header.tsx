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
    <header ref={header} className="material-groove-b sticky top-0 z-40 bg-background">
      <div
        className="site-bar mx-auto flex h-16 max-w-6xl items-center gap-2 px-[clamp(.375rem,4vw,1rem)] sm:px-6"
        onClickCapture={(event) => {
          if (mobileOpen && !menuButton.current?.contains(event.target as Node)) dismiss()
        }}
      >
        <LocaleLink to="/" aria-label={t('app.name')} className="material-text flex min-h-11 shrink-0 items-center gap-2 text-xl font-semibold tracking-tight">
          <img
            src="/icons/whale-brand.png"
            alt=""
            width="32"
            height="32"
            className="art-mark size-8 object-contain"
            aria-hidden
          />
          <span className="hidden min-[384px]:inline md:hidden lg:inline">{t('app.name')}</span>
        </LocaleLink>

        <nav aria-label={t('nav.menu')} className="ml-2 hidden items-center md:flex lg:ml-4 lg:gap-1">
          <Destinations />
        </nav>

        <button
          type="button"
          aria-label={t('nav.search')}
          aria-haspopup="dialog"
          aria-keyshortcuts="Control+k Meta+k"
          onClick={() => setOverlay('search')}
          className="press hit-area ml-auto inline-flex size-9 shrink-0 items-center justify-center gap-2 rounded-full text-sm max-[276px]:hidden max-xl:hover:bg-muted xl:material-face xl:w-auto xl:px-3 xl:text-muted-foreground"
        >
          <SearchIcon className="size-4" weight="bold" />
          <span className="hidden xl:inline">{t('nav.search')}</span>
          <kbd aria-hidden className="material-kbd ml-2 hidden rounded-md px-1.5 py-0.5 font-sans text-[11px] leading-4 xl:inline">
            &#8984;K
          </kbd>
        </button>

        {SOCIAL.map((entry) => (
          <a
            key={entry.href}
            href={entry.href}
            aria-label={t(entry.key)}
            title={t(entry.key)}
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
          className="press hit-area grid size-9 shrink-0 place-items-center rounded-full hover:bg-muted aria-expanded:bg-accent aria-expanded:text-accent-foreground md:hidden"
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

      {mobileOpen ? (
        <nav
          id="mobile-nav"
          aria-label={t('nav.menu')}
          onKeyDown={(event) => {
            // The global Escape handler unmounts the focused menu link.
            if (event.key === 'Escape') menuButton.current?.focus()
          }}
          className="material-panel rounded-continuous-xl absolute inset-x-2 top-full ml-auto max-w-md overflow-hidden md:hidden"
        >
          <div className="grid max-h-[calc(100dvh-5rem)] gap-x-2 overflow-y-auto overscroll-contain p-2 min-[360px]:grid-cols-2">
            <Destinations onSelect={dismiss} />
            {SOCIAL.map((entry) => (
              <a
                key={entry.href}
                href={entry.href}
                rel="noreferrer noopener"
                target="_blank"
                onClick={dismiss}
                className="flex min-h-11 items-center gap-2.5 rounded-lg px-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <entry.icon className="size-4 shrink-0" weight="bold" />
                {t(entry.key)}
              </a>
            ))}
            <button
              type="button"
              aria-haspopup="dialog"
              className="flex min-h-11 items-center gap-2.5 rounded-lg px-2 text-sm font-medium hover:bg-muted min-[276px]:hidden"
              onClick={() => {
                menuButton.current?.focus()
                setOverlay('search')
              }}
            >
              <SearchIcon className="size-4 shrink-0" weight="bold" />
              {t('nav.search')}
            </button>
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

function Destinations({ onSelect }: { onSelect?: () => void }) {
  const t = useT()
  return NAV.map((entry) => (
    <LocaleNavLink
      key={entry.to}
      to={entry.to}
      onClick={onSelect}
      className={({ isActive }) =>
        cn(
          'inline-flex min-h-11 items-center gap-2.5 rounded-lg px-2 text-sm font-medium transition-colors md:min-h-9 md:gap-1.5 md:whitespace-nowrap md:rounded-full lg:px-3 pointer-coarse:min-h-11',
          isActive
            ? 'bg-accent text-accent-foreground'
            : 'text-muted-foreground hover:bg-muted hover:text-foreground',
        )
      }
    >
      {({ isActive }) => (
        <>
          <entry.icon className="size-4 shrink-0" weight={isActive ? 'fill' : 'bold'} />
          {t(entry.key)}
        </>
      )}
    </LocaleNavLink>
  ))
}

/**
 * The root loader reads the same theme cookie before first paint.
 */
function ThemeToggle() {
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
      className="press hit-area grid size-9 shrink-0 place-items-center rounded-full hover:bg-muted"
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
