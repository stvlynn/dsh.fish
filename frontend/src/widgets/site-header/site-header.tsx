import { useNavigate } from 'react-router'
import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { EASE_OUT } from '@/shared/lib/ease'
import { IconSwap } from '@/shared/ui/icon-swap'
import { LocaleLink, LocaleNavLink, useLocalePath } from '@/shared/ui/locale-link'
import { AccountMenu } from '@/features/account-menu'
import { CatalogSearchPalette } from '@/features/catalog-search'
import { LocaleSwitcher } from '@/features/locale-switcher'
import { useT } from '@/shared/config/i18n'
import { HUB_DISCORD_URL, HUB_REPO_URL } from '@/shared/config/site'
import { writeThemeCookie } from '@/shared/lib/theme'
import { cn } from '@/shared/lib/utils'
import {
  BrowseIcon,
  CloseIcon,
  DarkThemeIcon,
  DashboardIcon,
  DiscordIcon,
  DocsIcon,
  BlogIcon,
  GithubIcon,
  LightThemeIcon,
  MenuIcon,
  SearchIcon,
  SubmitIcon,
  type Icon,
} from '@/shared/ui/icon'

/**
 * The four destinations, each with the mark it keeps everywhere else: the same
 * glyph identifies a destination in the bar, in the mobile sheet, in the command
 * palette and in the footer, which is what lets a reader learn it once.
 */
const NAV: readonly { to: string; key: string; icon: Icon }[] = [
  { to: '/browse', key: 'nav.browse', icon: BrowseIcon },
  { to: '/docs', key: 'nav.docs', icon: DocsIcon },
  { to: '/blog', key: 'nav.blog', icon: BlogIcon },
  { to: '/submit', key: 'nav.submit', icon: SubmitIcon },
]

/**
 * The project's source and its community, in the bar and in the mobile sheet.
 *
 * Both are icon-only in the bar: a logo mark that a reader already recognises
 * needs no word beside it, and the word would cost the room the destinations
 * need. The accessible name carries it for anyone the mark does not reach.
 */
const SOCIAL: readonly { href: string; key: string; icon: Icon }[] = [
  { href: HUB_REPO_URL, key: 'nav.github', icon: GithubIcon },
  { href: HUB_DISCORD_URL, key: 'nav.discord', icon: DiscordIcon },
]

export function SiteHeader({ hasSessionCookie }: { hasSessionCookie: boolean }) {
  const t = useT()
  const navigate = useNavigate()
  const localePath = useLocalePath()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)

  const commands = useMemo(
    () => [
      ...NAV.map((entry) => ({
        id: entry.to,
        label: t(entry.key),
        group: t('nav.browse'),
        icon: entry.icon,
        onSelect: () => navigate(localePath(entry.to)),
      })),
      {
        id: 'dashboard',
        label: t('nav.dashboard'),
        group: t('nav.dashboard'),
        icon: DashboardIcon,
        onSelect: () => navigate(localePath('/dashboard')),
      },
    ],
    // `t` and `localePath` are both derived from the request's language, so the
    // palette's labels and destinations change together when it does.
    [navigate, localePath, t],
  )

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="site-bar mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:px-6">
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
          <span className="hidden min-[370px]:inline md:hidden lg:inline">{t('app.name')}</span>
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
          onClick={() => setPaletteOpen(true)}
          className="press hit-area ml-auto grid size-9 shrink-0 place-items-center rounded-full hover:bg-muted xl:hidden"
        >
          <SearchIcon className="size-4" weight="bold" />
        </button>
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="press ml-auto hidden h-9 items-center gap-2 material-face rounded-full px-3 text-sm text-muted-foreground xl:flex"
        >
          <SearchIcon className="size-4" weight="bold" />
          {t('nav.search')}
          <kbd className="ml-2 rounded border border-border px-1.5 py-0.5 font-mono text-[10px]">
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
          type="button"
          aria-label={t('nav.menu')}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((open) => !open)}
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
      <AnimatePresence initial={false}>
      {mobileOpen ? (
        <motion.nav
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
          className="overflow-hidden border-t border-border bg-background px-6 md:hidden"
        >
          {/* Destinations only, the two outbound ones labelled because the bar
              has no room to label them. Account actions stay in the avatar menu,
              which is in the bar at every width. */}
          <div className="py-3">
          {NAV.map((entry) => (
            <LocaleNavLink
              key={entry.to}
              to={entry.to}
              onClick={() => setMobileOpen(false)}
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
              onClick={() => setMobileOpen(false)}
              className="flex min-h-11 items-center gap-2.5 text-sm font-medium text-muted-foreground"
            >
              <entry.icon className="size-4" weight="bold" />
              {t(entry.key)}
            </a>
          ))}
          </div>
        </motion.nav>
      ) : null}
      </AnimatePresence>

      <CatalogSearchPalette
        commands={commands}
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
      />
    </header>
  )
}

/**
 * The root loader reads the same theme cookie before first paint.
 */
function ThemeToggle({ className }: { className?: string }) {
  const t = useT()
  // Initialised from what is actually painted, which covers all three cases:
  // an explicit class from the server, or the system preference when there is
  // no cookie yet.
  const [dark, setDark] = useState(false)
  useEffect(() => {
    const root = document.documentElement
    setDark(
      root.classList.contains('dark') ||
        (!root.classList.contains('light') &&
          window.matchMedia('(prefers-color-scheme: dark)').matches),
    )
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
