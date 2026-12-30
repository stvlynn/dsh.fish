import { useId, type ReactNode } from 'react'
import { useT } from '@/shared/config/i18n'
import { NextPageIcon } from '@/shared/ui/icon'

export interface ArticleHeading {
  readonly title: string
  readonly url: string
  readonly depth: number
}

/** One set of anchor links, inline on narrow pages and sticky in the wide gutter. */
export function ArticleBody({ toc, children }: { toc: readonly ArticleHeading[]; children: ReactNode }) {
  const t = useT()
  const id = useId()
  const label = t('docs.onThisPage')

  return (
    <div className="flex min-w-0 flex-col gap-5 [overflow-wrap:anywhere] xl:flex-row-reverse xl:gap-8">
      {toc.length > 0 ? (
        <nav
          aria-label={label}
          className="min-w-0 xl:[@media(min-height:26rem)]:sticky xl:top-24 xl:h-fit xl:w-44 xl:shrink-0"
        >
          <input id={id} type="checkbox" className="peer sr-only xl:hidden" aria-controls={`${id}-links`} />
          <label
            htmlFor={id}
            className="material-groove-b flex min-h-11 cursor-pointer items-center justify-between gap-2 text-sm font-medium peer-checked:[&>svg]:rotate-90 peer-focus-visible:outline-2 xl:hidden"
          >
            {label}
            <NextPageIcon className="size-4 shrink-0" weight="bold" />
          </label>
          <p className="material-groove-b hidden pb-2 text-sm font-semibold xl:block">
            {label}
          </p>
          <ol
            id={`${id}-links`}
            className="mt-2 hidden max-h-[50svh] overflow-y-auto overscroll-contain text-sm peer-checked:block xl:block xl:max-h-[max(8rem,calc(100svh-9rem))]"
          >
            {toc.map((item) => (
              <li key={item.url} style={{ paddingInlineStart: Math.max(0, item.depth - 2) * 12 }}>
                <a
                  href={item.url}
                  className="block px-0.5 py-2.5 text-muted-foreground hover:text-foreground xl:py-1.5"
                >
                  {item.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      ) : null}
      <article className="min-w-0 flex-1 text-[15px] leading-7 text-foreground/90 [&_:is(h2,h3,h4)]:scroll-mt-24">
        {children}
      </article>
    </div>
  )
}
