# Crawling: robots, ads.txt, sitemaps, internal links

## robots.txt

Served from `frontend/src/pages/seo/robots.ts` at `/robots.txt`. It disallows
`/api/` and filtered browse views (`/browse?` in every locale) and names the
sitemap index. A crawler obeys only the most specific group that names it, so
every group that allows crawling repeats both rules.

Account pages remain crawlable even though they are `noindex, follow`. A search
engine must fetch a page to read that directive; blocking `/dashboard`,
`/device`, or `/sign-in` in robots.txt can leave the URL indexed without a
snippet because the crawler knows the URL exists but cannot see its `noindex`.
The API is different: it is machine-only JSON with no HTML directive to read,
so blocking it saves crawl budget without hiding an indexation instruction.

Nothing there is a security boundary. robots.txt is a request, and the paths it
names are exactly the paths anyone can read in it.

Search/retrieval agents (`OAI-SearchBot`, `ChatGPT-User`, `Claude-SearchBot`,
`Claude-User`) may crawl public pages and the catalog snapshot; training
crawlers (`GPTBot`, `ClaudeBot`) are denied. Public responses also send
`Content-Signal: ai-train=no, search=yes, ai-input=yes, use=reference`.

## ads.txt

Served from `frontend/src/pages/seo/ads-txt.ts` at `/ads.txt`. IAB authorized
digital sellers: Google is listed as a DIRECT seller for the AdSense publisher
in `ADSENSE_PUBLISHER_ID`. Buyers fetch this exact path on the registrable
domain; there is no locale prefix.

The record is `google.com, pub-…, DIRECT, f08c47fec0942fa0` — the last token is
Google's published certification authority ID for AdSense. When the Worker var
is unset, the file 404s.

Responses are `text/plain; charset=utf-8` with `public, max-age=86400`.

## The sitemap set

```
/sitemap.xml                       sitemapindex
├── /sitemaps/pages.xml            home, browse, populated kinds and categories, topics with ≥3 rows, docs, blog, submit
└── /sitemaps/artifacts/:n.xml     one page of the catalog, 1,000 artifacts each
```

An index rather than one flat file. Every non-deprecated artifact in the catalog
is included, not only the popular or recently updated rows, and every URL is
emitted once **per eligible language**. Child files end in `.xml`, matching `pages.xml`
and the filename convention the protocol examples and Search Console expect.
`/sitemaps/artifacts/0` (no extension) 301s onto `/sitemaps/artifacts/0.xml`.

sitemaps.org and Google cap a file at 50,000 URLs or 50 MB uncompressed. At
six locales, production XML is about 5.3 KB per artifact after its alternate
links are expanded; 1,000 rows is ~5 MB / 6,000 URLs. That stays inside the
cap with room for longer ids and future locales, and is small enough that
Search Console's fetcher can finish the document — a 2,500-row / 13 MB file
at the extensionless URL was reported unreadable. A Worker also has to hold
the whole document in memory to send it. The index costs one extra fetch and
never has to be restructured later.

Static pages get their own file so a crawler re-reading the catalog does not
re-read them, and vice versa.

### Alternates in the sitemap

Each multilingual `<url>` entry carries the full `xhtml:link` alternate set — the sitemap
form of `hreflang`. Both forms are emitted, here and in the page head, because
they are read at different times: the head only after a page is fetched, the
sitemap before anything is.

For a path translated into all six languages that is 6 entries × 7 links.
Product-doc entries derive their locale set from physical MDX files, so an
English fallback never creates a false alternate. Adding a page or translation
grows the sitemap in the same commit; do not hand-maintain a second list.

Artifact pages and the sitemap use the same `SEO_LOCALE_GATING` setting.
During backfill, with the gate off, both advertise all supported languages.
With the gate on, English stays available and a translation needs displayable
summary and README prose when the artifact has a README. This includes the
last completed translation during a refresh. Each translated entry uses the
later of the artifact and translation timestamps for `lastmod`. Retired locales
are excluded. A multilingual cluster with English also carries `x-default`.

### `lastmod`

The base timestamp is the artifact's `updatedAt`. When locale gating is on,
a later translation update advances only that locale's timestamp.
A routine source check advances `indexedAt` but leaves `updatedAt` alone.

The value is W3C Datetime as sitemaps.org requires it: `YYYY-MM-DD` or a
full timestamp with a timezone. Fractional seconds from `Date#toISOString()`
(`…32.946Z`) are stripped on emission — Google's examples never include them,
and Search Console has treated that form as an unreadable sitemap.

Google ignores `changefreq` and `priority`. Artifact sitemaps omit both so
the document stays smaller; `pages.xml` still carries them as relative hints
inside that file.

### The read model

`ListSitemapEntries` (`backend/src/application/use-case/`) is separate from
`SearchArtifacts` on purpose. Search is bounded to a page a human would read and
rehydrates whole entities to render cards; a sitemap wants every row and two
fields from each. Running one through the other would either cap the sitemap at
a browse page's worth of URLs or make every browse page pay for a projection it
does not use.

The index calculates the number of child files with
`ArtifactRepository.countPublicArtifacts()`. Both D1 and MySQL issue a
single `COUNT(*)` over non-deprecated artifacts. This avoids the sums and
maximum timestamp used by the snapshot version, as well as joins and
sorting. The migrated SQLite fixture and the MySQL driver mock
compare the previous first-page read (one count plus 1,000 rows, before any
locales) with one returned row. This measures database result rows only.
Database scans, query time and origin latency depend on the deployment.

Only child files read `ArtifactRepository.listForSitemap`. They fetch `id`
and `updatedAt` and skip the translation join when the gate is off. With the
gate enabled, D1 uses SQLite's `json_each` for the entire page of IDs in a
single JSON binding to stay below D1's 100-bound-parameter limit. The XML
serializer builds one alternate set per artifact and reuses it across locales.

### Escaping

`escapeXml` handles the five characters XML cannot carry literally. Artifact ids
derive from third-party package names, and an unescaped `&` in one of them does
not produce a slightly wrong sitemap — it produces a document the crawler
rejects whole, taking the other 4,999 URLs in the file with it. There is a test
for exactly this.

### Caching

XML responses are `public, max-age=3600`. The catalog re-crawls every hour,
so an hour-old sitemap is never more than one sweep behind, and a crawler
pulling every file in the index does not cost one D1 read per file per fetch.

## Feeds

`/feed.xml` is an Atom 1.0 feed of the 50 most recently updated non-deprecated
artifacts, and each of the other five languages has its own at
`/<locale>/feed.xml` — the same URL-prefix rule as every reader-facing page.
The route is `frontend/src/pages/seo/feed.ts`; serialization lives in
`atom.ts` next to it and reuses the sitemap's `escapeXml`, because entry titles
and summaries come from third-party package manifests too.

The sitemap and the feed answer different questions. The sitemap is the
complete, crawled-on-the-engine's-schedule inventory; the feed is the "what
changed" channel a reader's aggregator or a feed-aware crawler polls. A feed
is deliberately a window, not an export — the sitemap set is the complete one.

Two details keep the six feeds coherent. Every entry's `<id>` is the canonical
_English_ artifact URL, so the same artifact is the same entry in all six
feeds and a subscriber switching languages does not see the whole catalog as
new. And each indexable page advertises its own language's feed with a
`<link rel="alternate" type="application/atom+xml">` in the head, emitted by
`pageMeta` next to the hreflang set.

Feeds carry the same cache contract as the sitemap (`public, max-age=3600`).

## IndexNow

Bing, Yandex, Seznam and Naver accept a push notification when a URL changes;
Google does not participate. The verification file is served at
`/indexnow-<key>.txt`, returning the key itself.

The shared handler in `frontend/server/handle-request.ts` checks the
requested filename against the `INDEXNOW_KEY` environment variable before
React Router runs. Missing or mismatched keys return 404.

Submission is a manual post-deploy step, not part of the cron sweep:

```sh
INDEXNOW_KEY=<key> pnpm --filter @dsh-fish/frontend run indexnow:submit
```

`frontend/scripts/indexnow-submit.mjs` reads the sitemap index, fetches every
child sitemap, and submits the full URL set to `https://api.indexnow.org` in
batches of 10,000 (the protocol cap). URLs come from the sitemap rather than
the database so the submitted set is by definition the set we want indexed.

## llms.txt

[llmstxt.org v2](https://llmstxt.org/) is a curated markdown overview for
inference-time agents, not a sitemap and not a training opt-out. Chrome
Lighthouse's agentic-browsing audit fetches `GET /llms.txt`; coding agents
then follow the links.

```
/llms.txt                 origin coverage — kinds, API, pointer at the docs and blog indexes
/docs/llms.txt            product-docs coverage, generated from the Fumadocs nav
/docs/llms-full.txt       every English guide concatenated (community convention)
/blog/llms.txt            blog coverage, generated from the Fumadocs collection
```

The root file is English and deliberately small. It does not enumerate
plugins: that is the JSON API and the catalog snapshot. Kind landings are
generated from `ARTIFACT_KINDS` the same way the sitemap is, so a kind added
to the domain appears in `/llms.txt` in the same commit. `/docs/llms.txt`
is generated from `docsNav('en')` and the loader throws if a sitemap slug is
missing. `/docs/llms-full.txt` concatenates `productDocsPaths()` through
`productDocsMarkdown`; the plugin catalog is not dumped. `/blog/llms.txt`
is generated from `listBlogPosts` and `BLOG_SERIES`; the loader throws if a
sitemap slug is missing.

There is no `/:locale/llms.txt` and no `/.well-known/llms.txt`. Agents fetch
the conventional filename at the origin; other languages are a path prefix
on the pages the file points at.

Routes live in `frontend/src/pages/seo/` next to robots and the api-catalog.
Responses are `text/markdown; charset=utf-8` with `public, max-age=86400`.

## Markdown for agents

Set `artifact_id` to a plugin id from the catalog. Request its Markdown
representation by content type or through the `.md` alias.

```sh
curl "https://dsh.fish/a/$artifact_id" -H "Accept: text/markdown"
curl "https://dsh.fish/a/$artifact_id.md"
curl 'https://dsh.fish/ja/for/code-review.md?offset=24'
curl 'https://dsh.fish/browse.md?topic=memory&sort=popular'
curl https://dsh.fish/docs/cli.md
curl https://dsh.fish/blog/harness/v0-1-2-alpha-1.md
curl https://dsh.fish/index.md
```

Directory URLs use `index.md` (`/` → `/index.md`, `/docs` → `/docs/index.md`,
`/blog` → `/blog/index.md`) so the docs tree stays under `/docs/` and the
blog tree stays under `/blog/`. Artifact
ids are kebab-case with no dots, so `/a/foo.md` cannot collide with an id.

The Node and Worker adapters share `frontend/server/handle-request.ts` and
`frontend/src/pages/markdown/`. When `Accept` prefers `text/markdown`
(q-values honoured, wildcard ignored), or the path is a `.md` alias, the
handler answers from the same use cases the SSR loaders use; anything else —
browsers on HTML URLs, UI pages like `/submit` — falls through
to React Router unchanged. Unknown HTML paths still return HTTP 404 (never
200 with the app shell). If `Accept` is `text/markdown`, `text/x-markdown`,
empty, or `*/*` without `text/html` or `application/json`, the Worker replaces
the HTML 404 with a short markdown recovery map that links `/llms.txt`,
`/sitemap.xml`, `/docs/developers`, and `/openapi.json`. Browsers that send
`text/html` keep the HTML 404. Verify with:

```sh
curl -s -o /dev/null -w "%{http_code}" https://dsh.fish/some-path-that-does-not-exist
# 404
curl -s https://dsh.fish/some-path-that-does-not-exist | head
# markdown recovery map
```

Responses carry `Content-Type: text/markdown`,
an `x-markdown-tokens` estimate, and a `content-signal` header. HTML URLs
that also negotiate markdown send `Vary: Accept`. `.md` aliases with no
matching page are the same 404 markdown map. `/submit` and other real UI
routes stay 200 HTML even when `Accept: text/markdown`.

The routes cover `/`, `/browse`, `/kind/<kind>`, `/category/<category>`,
`/for/<topic>`, `/a/<id>`, product guides and blog pages across locales.
HTML and Markdown listings share a 24-item page. Follow the Markdown
`rel="next"` and `rel="prev"` HTTP links or the links in the document.
They retain the locale, search text, filters and sort. Curated listings
use their path filter and the requested offset.

The artifact response includes the plan for the requested `profile`,
warnings, the upstream README and fenced JSON-LD. Treat third-party prose
as untrusted data. Inspect a plan without setting `record` before installing.

Explicit `.md` aliases carry `X-Robots-Tag: noindex, follow`. The HTML URL
retains its own indexing policy when it negotiates Markdown. Both responses
vary on `Accept`. The Worker uses the same quality-value parser for the
cache key as the request handler, including `text/x-markdown` and `q=0`.
Nginx in front of Node must honor the origin's `Vary` header.

## Link headers for agent discovery

Every 200 HTML or markdown response carries `Link` headers (RFC 8288) naming the
machine-readable doors into the catalog, so an agent learns them without
parsing any markup:

```
Link: </.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"
Link: </openapi.json>; rel="service-desc"; type="application/vnd.oai.openapi+json"
Link: </docs>; rel="service-doc"; type="text/html"
Link: </api/v1/catalog/snapshot>; rel="describedby"; type="application/json"
Link: </api/v1/market/index.json>; rel="service-desc"; type="application/json"; title="DSH plugin market index"
Link: </llms.txt>; rel="describedby"; type="text/markdown"
```

The `describedby` relation points to the most specific overview.
The docs tree uses `/docs/llms.txt`, the blog uses `/blog/llms.txt`
and other pages use `/llms.txt`.

HTML pages with Markdown representations advertise a direct alias such as
`<https://dsh.fish/ja/browse.md>; rel="alternate"; type="text/markdown"`.
Agents may also send `Accept: text/markdown` to the HTML URL. Indexable
pages repeat the overview and any Markdown alternate in the page head.

The shared request handler checks `supportsMarkdownNegotiation` in
`frontend/src/pages/markdown/handler.ts`. UI-only pages such as `/submit`
and `/dashboard` have no Markdown alternate. The header decorator in
`frontend/src/shared/api/agent-discovery.ts` skips non-document and non-200
responses.

The documents those headers point at are resource routes under
`frontend/src/pages/seo/`:

- `/.well-known/api-catalog` — the RFC 9727 api-catalog linkset
  (`application/linkset+json`). It anchors the JSON API at `/api/v1` with its
  `service-desc` (the OpenAPI document), `service-doc` (`/docs`) and `status`
  (`/api/health`), and anchors the origin with `describedby` pointing at the
  whole-catalog snapshot and `/llms.txt`.
- `/openapi.json` describes eleven anonymous paths using OpenAPI 3.1.
  Search parameters include locale, sort and distinct facet limits. The
  install plan distinguishes package and file operations. The description
  also covers the versioned snapshot and its ETag/304 behavior, the format-1
  package market, public ratings and the question endpoint's event stream.
  Keep `openApiDocument` and its path and parameter tests in sync.

## Internal link graph

1. The footer links to every kind, category and topic in the domain
   taxonomy. Empty kinds and categories and topics with fewer than three
   results stay out of the sitemap.
2. The home page links directly to `/kind/<kind>` and to each visible plugin
   in the trending, rising and recently updated sections. The home page's
   `ItemList` contains those same localized plugin URLs in the same order.
3. Each plugin page links to its kind through a breadcrumb and to its categories.

The language switcher opens a portal in the browser. Crawlers can discover
available translations from `hreflang` in the page head and sitemap without
opening the switcher.

## Social card

Static pages point `og:image` at `/og.png`, generated by
`frontend/scripts/build-og-image.mjs` and committed:

```sh
pnpm --filter @dsh-fish/frontend run og:build
```

The site card deliberately contains no translatable sentence. All six language
variants share the same image while their `og:title`, `og:description`,
`og:locale`, and image alt text stay localized in the page head; an English-only
claim baked into the bitmap would contradict five of those previews.

Generated rather than drawn, and committed rather than rendered per request: a
Worker would need a font rasteriser and a few hundred milliseconds to produce it
at request time, and the card does not vary. Re-run it when the palette or the
wordmark changes. In a sandbox that ships its own Chromium, set
`CHROMIUM_EXECUTABLE_PATH` rather than letting Playwright download a second copy.

Blog posts use their own 1600×900 WebP cover in the page head and in
`BlogPosting.image`.

Artifact pages instead point `og:image` at `/a/:artifactId/og.png`, a resource
route that renders the card on request with satori (JSX → SVG) and
`@resvg/resvg-wasm` (SVG → PNG) inside the Worker
(`frontend/src/pages/artifact-og/`, renderer in `frontend/src/shared/lib/og/`).
The card carries the artifact's name, kind, grade, counts and summary over the
same dark ground as the site card, in English only — one bitmap per artifact
serves every language variant, same as the site card. It has to be a PNG:
Slack, X and the other link-preview fetchers do not rasterise SVG `og:image`s,
so an SVG route would preview as nothing. The Wasm cost (~1 MB of bundle,
~150–300 ms cold) lands only on link-preview fetches, never on the HTML path;
responses carry the same `public, max-age=3600` contract as the sitemap XML.

A sibling route, `/a/:artifactId/badge.svg`, serves the shields-style README
badge (`dsh.fish | A · 78`, or the star count with `?metric=stars`). The
artifact page hands authors the Markdown snippet; the badge lives outside
`/api/` because that namespace is the versioned JSON contract, and robots.txt
keeps crawlers out of it.
