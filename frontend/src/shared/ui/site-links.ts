import { HARNESS_REPO_URL, HUB_DISCORD_URL, HUB_REPO_URL } from '@/shared/config/site'
import { BlogIcon, BrowseIcon, DiscordIcon, DocsIcon, ExternalLinkIcon, GithubIcon, SubmitIcon } from './icon'

export const NAV = [
  { to: '/browse', key: 'nav.browse', icon: BrowseIcon },
  { to: '/docs', key: 'nav.docs', icon: DocsIcon },
  { to: '/blog', key: 'nav.blog', icon: BlogIcon },
  { to: '/submit', key: 'nav.submit', icon: SubmitIcon },
] as const

export const SOCIAL = [
  { href: HUB_REPO_URL, key: 'nav.github', icon: GithubIcon },
  { href: HUB_DISCORD_URL, key: 'nav.discord', icon: DiscordIcon },
] as const

export const EXTERNAL = [
  ...SOCIAL,
  { href: HARNESS_REPO_URL, key: 'nav.harness', icon: ExternalLinkIcon },
] as const
