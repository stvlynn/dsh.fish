import { useId, useRef, type ReactNode } from 'react'
import { DashboardIcon, SignOutIcon } from '@/shared/ui/icon'
import { signOut, useSession } from '@/shared/api/auth-client'
import { useT } from '@/shared/config/i18n'
import { LocaleLink } from '@/shared/ui/locale-link'
import { Avatar } from '@/shared/ui/avatar'

/**
 * The signed-in identity, and everything that acts on it.
 *
 * GitHub is the only sign-in, so the portrait Better Auth cached from that
 * OAuth profile is what proves, at a glance, which account a page is being
 * read as. It doubles as the trigger for the account actions, which keeps one
 * control in the bar instead of a row of text links.
 */
export default function SessionMenu({
  pending,
  signedOut,
}: {
  pending: ReactNode
  signedOut: ReactNode
}) {
  const t = useT()
  const { data: session, isPending } = useSession()
  const id = useId()
  const panel = useRef<HTMLDivElement>(null)
  const user = session?.user

  if (isPending) return pending
  if (!user) return signedOut

  const name = user.name || user.email || ''

  return (
    <>
      <button
        type="button"
        aria-label={t('account.menu')}
        aria-haspopup="dialog"
        popoverTarget={id}
        className="press hit-area shrink-0 rounded-full outline-offset-2"
      >
        <Avatar src={user.image} name={name} />
      </button>

      <div
        id={id}
        ref={panel}
        popover="auto"
        role="dialog"
        aria-label={t('account.menu')}
        onToggle={(event) => {
          if (event.newState === 'open') event.currentTarget.querySelector('a')?.focus()
        }}
        className="material-panel rounded-continuous-xl fixed inset-auto top-16 right-[max(.75rem,calc(50%-34.5rem))] m-0 max-h-[calc(100dvh-5rem)] w-[min(15rem,calc(100vw-1.5rem))] overflow-auto overscroll-contain p-1.5 [overflow-wrap:anywhere]"
      >
        <div className="material-groove-b mb-1 flex items-center gap-2.5 px-2 py-2.5">
          <Avatar src={user.image} name={name} />
          <span className="min-w-0">
            <span className="block text-sm font-medium">{name}</span>
            {user.email && user.email !== name ? (
              <span className="block text-xs text-muted-foreground">{user.email}</span>
            ) : null}
          </span>
        </div>

        <LocaleLink
          to="/dashboard"
          onClick={() => panel.current?.hidePopover()}
          className="flex min-h-11 items-center gap-2.5 rounded-lg px-2 text-sm font-medium hover:bg-muted"
        >
          <DashboardIcon className="size-4 text-muted-foreground" weight="bold" />
          {t('nav.dashboard')}
        </LocaleLink>
        <button
          type="button"
          onClick={() => {
            panel.current?.hidePopover()
            void signOut()
          }}
          className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2 text-start text-sm font-medium hover:bg-muted"
        >
          <SignOutIcon className="size-4 text-muted-foreground" weight="bold" />
          {t('nav.signOut')}
        </button>
      </div>
    </>
  )
}
