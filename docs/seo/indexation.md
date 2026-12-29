# What is indexed

Being in the index is not free: a crawler has a budget for this origin, and
every near-duplicate URL it spends that budget on is a plugin page it did not
fetch. The rule is that a URL is offered to the index only when it is the
canonical home of something.

## The table

| URL                                 | Indexed              | Why                                                                                                                                                                             |
| ----------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/` and `/:locale`                  | ✅                   | The landing page, per language.                                                                                                                                                 |
| `/a/:artifactId`                    | ✅                   | One per eligible locale under the translation gate.                                                                                                               |
| `/kind/:kind`                       | ✅ (nonempty page 1) | "Skills for DeepSeek Harness" is a phrase people type. Retired `/kind/mcp-server` and `/kind/hook-bridge` 301 onto `/browse`.                                                  |
| `/category/:category`               | ✅ (nonempty page 1) | The "what is it for" axis people search along.                                                                                                                                  |
| `/for/:topic`                       | ✅ (page 1, ≥3 rows) | Curated workflow pages; thin and paginated variants remain `noindex, follow`.                                                                                                   |
| `/browse` (bare)                    | ✅                   | The catalog itself.                                                                                                                                                             |
| `/browse?…` any query               | ❌ robots `Disallow` | A view of a listing that already has a canonical home. Also `noindex, follow` for crawlers that ignore robots.txt. Over-bound facet unions return 404.                          |
| Later kind, category or topic pages | ❌ `noindex, follow` | Page two is a real page but not the page to land on for the term.                                                                                                               |
| Explicit `.md` aliases              | ❌ `noindex, follow` | The HTML URL owns indexing. The alias sends the directive as an HTTP header. |
| `/docs`                             | ✅                   | "How do I publish a dsh plugin" is a question people search.                                                                                                                    |
| `/docs/…` (MDX pages)               | ✅                   | One URL per physical locale guide (`/docs/cli`, `/docs/publish/skill`, …). Retired `/docs/publish/mcp-server` and `/docs/publish/hook-bridge` 301 onto `/docs/plugins`. Generated from the Fumadocs source into `pages.xml`; fallback-only locales are not advertised. |
| `/docs/search`                      | ❌                   | JSON title/description index for the section. Not a document.                                                                                                                   |
| `/blog`                             | ✅                   | The editorial index. Four series, newest first.                                                                                                                                 |
| `/blog/{series}`                    | ✅                   | Series landing (`harness`, `deepseek`, `changelog`, `notes`).                                                                                                                   |
| `/blog/{series}/{slug}`             | ✅                   | One URL per physical locale post. Generated from the Fumadocs blog collection into `pages.xml`; fallback-only locales are not advertised.                                      |
| `/blog/feed.xml`                    | ❌                   | Atom of every post. Discovery, not a document.                                                                                                                                  |
| `/blog/llms.txt`                    | ❌                   | Agent overview of the blog tree.                                                                                                                                                |
| `/submit`                           | ✅                   | Same — the explanation is public even though the form is gated.                                                                                                                 |
| `/dashboard`, `/sign-in`, `/device` | ❌ `noindex, follow` | Account pages. Nothing a search result should lead to.                                                                                                                          |
| 404s                                | ❌                   | A real 404 status, never a soft one.                                                                                                                                            |

`follow` is kept on everything excluded. A signed-in-only page is not worth
indexing, but the links out of it lead to pages that are.

## Faceted navigation

The catalog can mint effectively unlimited URLs: any combination of `kind`,
`category`, `topic`, `sort`, `verified`, `q` and `offset` is a distinct query string
over the same rows. This is the classic way a directory burns its crawl budget.

These mechanisms work together:

1. **robots.txt disallows filtered views.** Every crawling group carries
   `Disallow: /browse?` and its locale-prefixed forms (`/zh-CN/browse?`, …),
   following Google's faceted-navigation guidance: when filtered URLs need not
   be indexed, prevent crawling them. The bare `/browse` stays crawlable — the
   pattern requires a `?`. `noindex` alone did not reduce load: a crawler has to
   fetch a page to read it.
2. **Any query at all makes `/browse` `noindex`**, for crawlers that ignore
   robots.txt. The loader reports
   `filtered: [...url.searchParams.keys()].length > 0`.
3. **Facet unions are bounded.** At most 3 categories, 2 kinds and 2 topics may
   be combined (`backend/src/domain/artifact/facet-bounds.ts`). A larger union
   is a real 404 before any query runs. Once a facet is full, the filter rail
   stops linking its other values, and their tooltip says why.
4. **One URL per selection.** The rail writes parameters in a fixed order with
   set-valued filters sorted and de-duplicated, so the same selection is one
   cache key whatever order it was clicked in.
5. **Filter links carry `rel="nofollow"`.** The canonical home of a single-facet
   listing is `/kind/<kind>`, `/category/<category>` or `/for/<topic>`. The
   sitemap includes populated kinds and categories and topics with at least
   three results. A combination filter is a view of it.
6. **The single-facet listings get real paths**, so the terms worth ranking for
   have a stable, linkable, canonical document instead of a query string.

Keyword links on a plugin page point at `/browse?q=<keyword>` and are
`nofollow` for the same reason.

`nofollow` and `noindex` are hints, not load control. Production traffic showed
a crawler following the `nofollow` rail links one toggle at a time. Mechanisms 1
and 3 stop compliant and non-compliant crawlers respectively. Admission
(`docs/operations/vps-deployment.md#catalog-admission`) protects what remains.

## Locale quality gate

English is always eligible. With `SEO_LOCALE_GATING=true`, a translation
needs displayable summary prose and, if the artifact has a README, displayable
README prose. This includes a previous completed body while a replacement is
queued. The page head uses `availableLocales` and the sitemap query uses the
same eligibility criteria. With the gate off, both use every supported locale.
Check coverage before enabling the gate.

## Pagination

`CatalogPagination` renders real anchors with real `href`s — a listing whose
later pages are reachable only by JavaScript hides everything past its first
two dozen rows, which in a catalog is most of the catalog.

Page one is the bare path: the widget deletes `offset` rather than writing
`?offset=0`, so the first page has exactly one URL. Later pages are `noindex,
follow`, which keeps them crawlable as a path to the plugin pages on them while
keeping the term's landing page unambiguous.

Markdown shares the 24-item page size with HTML. Discovery headers link to
the same page and preserve only supported parameters. On artifact pages
the Markdown alternate carries `profile`, while the HTML canonical and
language alternates stay independent of the profile.

## Deprecated artifacts

A deprecated artifact still resolves, still renders, and is still linked from
pages that reference it — but it is excluded from the sitemap. It is not
something to actively invite a crawler to.

## Third-party readme text

A plugin page's readme is rendered as structured markdown, not as raw HTML.
`frontend/src/shared/ui/markdown.tsx` builds React elements from an AST,
`skipHtml` drops raw HTML, and every URL goes through a protocol allowlist —
there is no `dangerouslySetInnerHTML`. The prose is still the unique indexable
content a plugin page has; headings become real heading elements, which is
better for the crawler than a `<pre>` of the source.

## Artifact ask

Q&A on a plugin page is client-only. Crawlers still see the artifact document
(readme, install plan, reviews) without chat transcripts: nothing from Ada is
in the HTML the loader returns, and `POST /api/v1/artifacts/:id/ask` is not a
snapshot or sitemap URL.
