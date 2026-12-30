# URL strategy

One document, one URL, in six languages.

## Language lives in the path

| Language | Home | A plugin page |
|---|---|---|
| English (default) | `/` | `/a/acme-release-notes` |
| Simplified Chinese | `/zh-CN` | `/zh-CN/a/acme-release-notes` |
| Traditional Chinese | `/zh-TW` | `/zh-TW/a/acme-release-notes` |
| Japanese | `/ja` | `/ja/a/acme-release-notes` |
| Korean | `/ko` | `/ko/a/acme-release-notes` |
| Russian | `/ru` | `/ru/a/acme-release-notes` |

Sub-directories, not sub-domains and not a `?lang=` parameter:

- A directory inherits the origin's accumulated authority. A sub-domain starts
  from nothing and needs its own DNS record, certificate and verification.
- A query parameter is not reliably a separate document to a crawler — it looks
  like a session id or a filter, and is crawled and ranked accordingly.
- A path prefix is visible in a shared link, which is how most language-specific
  traffic actually propagates.

**The default language has no prefix.** `/browse` is English; `/en/browse` is a
301 to it. Publishing both is the single most common way a multilingual site
splits its own ranking signal across two URLs for one document.

**Retired languages redirect.** German, French, Spanish and Brazilian
Portuguese were served once and are no longer declared, so `/de/*`, `/fr/*`,
`/es/*` and `/pt-BR/*` 301 onto the same path in the default language —
`/de/browse` lands on `/browse`. Their stored README translations are left in
the database; they are simply not routed.

## Remembering the reader's choice

The prefix makes every entry point land in the link's language, which for a
bare link is the default one. The switcher therefore records an explicit
choice in the `dsh_locale` cookie, and a browser visit to a **bare** URL
carrying that cookie gets a 302 to the same page under the reader's prefix —
`/browse` becomes `/ja/browse`. A 302, not a 301: a preference is not a
permanent move, and the temporary redirect never enters the edge cache.

This preference applies only to bare reader URLs when the request accepts
HTML and does not prefer Markdown. A prefixed URL, a file such as a feed or
`.md` alias, an API request or a request without a locale cookie stays put.
See
[`../decisions/adr-0003-locale-prefix-with-preference-cookie.md`](../decisions/adr-0003-locale-prefix-with-preference-cookie.md).

## Routing

Every reader-facing route carries an optional first segment:

```ts
route(':locale?/browse', './pages/browse/browse-page.tsx')
```

One route module serves both `/browse` and `/ja/browse`. An optional segment
matches *any* first segment, so `/nonsense/browse` also reaches the browse
route with `locale === 'nonsense'`. Serving that would publish an unbounded set
of URLs all rendering the same English page, so **every localized loader starts
with `requireLocale(params.locale)`**, which throws a real 404 for anything that
is not a declared language.

This is not optional and not decorative. A loader that skips it is a duplicate
content generator.

## Canonical redirects

The shared Node and Worker handler in `frontend/server/handle-request.ts`
runs `canonicalLocaleRedirect` before routing. These requests receive a 301.

| Requested | Redirects to | Why |
|---|---|---|
| `/de/browse` | `/browse` | Retired languages fold into English. |
| `/en/browse` | `/browse` | The default language is served bare. |
| `/ZH-cn/browse` | `/zh-CN/browse` | React Router matches paths case-insensitively; a crawler does not. |

A first segment that is not a language at all is left alone — that is a page
path, and whether it exists is the router's question.

Retired category slugs 301 onto the live taxonomy at the same layer, after
locale folding and before the preferred-locale 302:

| Requested | Redirects to |
|---|---|
| `/category/coding` | `/category/git` |
| `/ja/category/models` | `/ja/category/model` |
| `/category/communication` | `/category/notify` |

Canonical ids (`/category/git`, `/category/other`) stay. An unknown id still
404s. The aliases are the previous hub ids and Oh-My-DSH's slugs; they are
not a second browse taxonomy.

Retired artifact kinds 301 onto `/browse` at the same layer. Their publish
guides fold onto `/docs/plugins`:

| Requested | Redirects to |
|---|---|
| `/kind/mcp-server` | `/browse` |
| `/kind/hook-bridge` | `/browse` |
| `/docs/publish/mcp-server` | `/docs/plugins` |
| `/docs/publish/hook-bridge` | `/docs/plugins` |

## Canonical tags and alternates

For an indexable page, `pageMeta` emits a self-referencing canonical URL
in the current language. A page with multiple indexable languages also
lists each of them, including itself, in reciprocal `hreflang` links.
When English is in that set, `x-default` points to its unprefixed URL.
Single-language pages omit the cluster.

The sitemap uses the same eligibility rules. A guide or blog post needs a
physical translation. Artifact eligibility depends on the
[locale quality gate](indexation.md#locale-quality-gate).

`hreflang` uses **script** subtags for Chinese (`zh-Hans`, `zh-Hant`) rather
than region ones. A reader in Singapore reads simplified Chinese and would be
excluded by a `zh-CN` region match; the script is exactly what distinguishes
the two catalogs that are actually maintained.

The canonical is built from the page's path **without its query string**. That
is what folds `/a/x?profile=web` into `/a/x`: previewing an install plan for a
different profile is the same document.

A `noindex` HTML page omits the canonical and language alternates from its
head. When an equivalent Markdown document exists, the HTTP `Link` header
can still point to it. A profile-specific preview keeps `profile` in the
Markdown link while the HTML canonical remains independent of the profile.

## No automatic language redirects

The site never redirects or varies the response based on `Accept-Language`.
Readers can switch languages from the header. Crawlers discover the
available languages through the page head and sitemap alternates.

## Trailing slashes

`splitLocalePath` normalises a trailing slash away, so `/browse/` and `/browse`
resolve to the same canonical URL.
