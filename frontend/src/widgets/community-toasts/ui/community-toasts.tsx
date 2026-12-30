import { useEffect, useState } from 'react'
import { useT } from '@/shared/config/i18n'
import {
  HUB_DISCORD_URL,
  HUB_ISSUES_URL,
  MAINTAINER_GITHUB_URL,
  MAINTAINER_NAME,
  MAINTAINER_X_URL,
} from '@/shared/config/site'
import { githubAvatarUrl } from '@/shared/lib/github-avatar'
import { Avatar } from '@/shared/ui/avatar'
import { DiscordIcon, GithubIcon, type Icon } from '@/shared/ui/icon'
import { ToastStack, type ToastItem } from '@/shared/ui/motion/toast-stack'
import { readDismissedToasts, writeDismissedToasts, type CommunityToastId } from '../model/dismissal'

// Let the initial page settle before adding live announcements.
const REVEAL_DELAY_MS = 900

interface CommunityToast {
  id: CommunityToastId
  icon?: Icon
  portrait?: string
  titleKey: string
  actionKey: string
  href: string
}

const MAINTAINER_PORTRAIT = githubAvatarUrl(MAINTAINER_GITHUB_URL, 56)

const TOASTS: readonly CommunityToast[] = [
  {
    id: 'discord',
    icon: DiscordIcon,
    titleKey: 'community.discord.title',
    actionKey: 'community.discord.action',
    href: HUB_DISCORD_URL,
  },
  {
    id: 'x',
    portrait: MAINTAINER_PORTRAIT,
    titleKey: 'community.x.title',
    actionKey: 'community.x.action',
    href: MAINTAINER_X_URL,
  },
  {
    id: 'feedback',
    icon: GithubIcon,
    titleKey: 'community.feedback.title',
    actionKey: 'community.feedback.action',
    href: HUB_ISSUES_URL,
  },
]

export interface CommunityToastsProps {
  /** Ids the reader has already retired, read from the cookie by the loader. */
  dismissed: readonly CommunityToastId[]
}

export function CommunityToasts({ dismissed }: CommunityToastsProps) {
  const t = useT()
  const [retired, setRetired] = useState<readonly CommunityToastId[]>([])
  const [revealed, setRevealed] = useState(false)
  const offered = TOASTS.filter(({ id }) => !dismissed.includes(id) && !retired.includes(id))
  const waiting = !revealed && offered.length > 0

  useEffect(() => {
    if (!waiting) return
    const timer = window.setTimeout(() => setRevealed(true), REVEAL_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [waiting])

  if (offered.length === 0) return null

  // Mount an empty live region first so additions are announced.
  const items: ToastItem<CommunityToastId>[] = waiting ? [] : offered.map((toast) => ({
    id: toast.id,
    icon: toast.portrait ? (
      <Avatar src={toast.portrait} name={MAINTAINER_NAME} size="sm" />
    ) : (
      toast.icon && <toast.icon className="size-4" weight="bold" />
    ),
    title: t(toast.titleKey),
    action: { label: t(toast.actionKey), href: toast.href, external: true },
  }))

  /** Remember a decision without changing what is on screen. */
  const record = (id: CommunityToastId) => {
    // A second click or another tab can record a dismissal between renders.
    writeDismissedToasts([...readDismissedToasts(document.cookie), ...dismissed, ...retired, id])
  }

  return (
    <ToastStack
      toasts={items}
      onDismiss={(id) => {
        record(id)
        setRetired((current) => current.includes(id) ? current : [...current, id])
      }}
      // Acting on a toast retires it too, but only in the cookie: taking it
      // off screen mid-click would cancel the navigation it was clicked for.
      onAction={record}
      labels={{ region: t('community.region'), dismiss: t('community.dismiss') }}
    />
  )
}
