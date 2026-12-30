import { useId } from 'react'
import { LanguageIcon } from '@/shared/ui/icon'
import { useT } from '@/shared/config/i18n'
import { cn } from '@/shared/lib/utils'
import { LocaleLinks } from './locale-links'

/** Browser-managed light dismissal and Escape also work before hydration. */
export function LocaleSwitcher({ className }: { className?: string }) {
  const t = useT()
  const id = useId()
  return (
    <>
      <button
        type="button"
        aria-label={t('nav.language')}
        popoverTarget={id}
        className={cn('press hit-area grid size-9 shrink-0 place-items-center rounded-full hover:bg-muted', className)}
      >
        <LanguageIcon className="size-4" weight="bold" />
      </button>
      <div
        popover="auto"
        id={id}
        className="fixed inset-auto top-16 right-[max(.75rem,calc(50%-32rem))] m-0 max-h-[calc(100dvh-4.5rem)] w-[min(14rem,92vw)] overflow-auto overscroll-contain rounded-2xl border border-border bg-card p-2 text-card-foreground shadow-lg"
      >
        <LocaleLinks itemClassName="min-h-11 rounded-lg px-3 py-1.5 text-sm hover:bg-muted" />
      </div>
    </>
  )
}
