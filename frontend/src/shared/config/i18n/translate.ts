import { DEFAULT_LOCALE, type Locale } from './locales'
import { splitLocalePath } from './path'
import { en, ja, ko, ru, zhCN, zhTW, type Catalog, type MessageKey } from './messages'

// Every request on the server can have a different locale. In the browser
// a language switch is a full navigation, so only the document's catalog
// and the English fallback are needed before hydration.
const assets = import.meta.glob<string>(['./messages/*.json', '!./messages/en.json'], {
  eager: true,
  import: 'default',
  query: '?url&no-inline',
})

export function catalogUrl(locale: Locale): string | undefined {
  if (locale === DEFAULT_LOCALE) return undefined
  const url = assets[`./messages/${locale}.json`]
  if (!url) throw new Error(`Missing catalog for ${locale}`)
  return url
}

async function documentCatalogs(locale: Locale) {
  const url = catalogUrl(locale)
  if (!url) return { en }
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Failed to load ${locale} catalog: ${response.status}`)
  return { en, [locale]: (await response.json()) as Catalog }
}

export const CATALOGS: Readonly<Partial<Record<Locale, Catalog>>> = Object.freeze(
  import.meta.env.SSR
    ? ({ en, 'zh-CN': zhCN, 'zh-TW': zhTW, ja, ko, ru } satisfies Record<Locale, Catalog>)
    : await documentCatalogs(splitLocalePath(window.location.pathname).locale),
)

export type { Catalog, MessageKey }

export type MessageParams = Readonly<Record<string, string | number>>

/** `{name}` placeholders. Anything else in the string is left alone. */
const PLACEHOLDER = /\{(\w+)\}/g

/**
 * Resolve a key in one language.
 *
 * A key with no translation falls back to English rather than rendering the raw
 * key: a half-translated page is a worse result for a reader than an English
 * sentence, and the catalog parity test already fails the build on a real gap,
 * so this path only ever runs for a key invented at a boundary. An unknown key
 * still returns itself, which is loud in review.
 *
 * No module-scoped "current locale" exists on purpose. One Worker isolate
 * serves many requests concurrently, so ambient locale state would let one
 * reader's language leak into another reader's response.
 */
export function translate(locale: Locale, key: string, params?: MessageParams): string {
  const catalog = CATALOGS[locale] as Record<string, string> | undefined
  const fallback = CATALOGS[DEFAULT_LOCALE] as Record<string, string>
  const template = catalog?.[key] ?? fallback[key] ?? key
  if (params === undefined) return template
  return template.replace(PLACEHOLDER, (match, name: string) =>
    name in params ? String(params[name]) : match,
  )
}

/** The bound form components use: `t(key, params?)` for one fixed locale. */
export type Translator = (key: string, params?: MessageParams) => string

export function translatorFor(locale: Locale): Translator {
  return (key, params) => translate(locale, key, params)
}
