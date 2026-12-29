# SEO and multilingual delivery

This section describes how dsh.fish is made findable — in six languages, for
every page the site owns, including every plugin it indexes.

## Documents

- [Search and agent research](evidence.md) and [registry measurements](../quality/discovery.md).
- [`url-strategy.md`](url-strategy.md) — language prefixes, canonical URLs, redirects.
- [`indexation.md`](indexation.md) — what is offered to the index and what is withheld.
- [`structured-data.md`](structured-data.md) — the schema.org graph and where each node comes from.
- [`crawling.md`](crawling.md) — robots.txt, ads.txt, the sitemap set, internal link graph.
- [`search-console.md`](search-console.md) — first Google Search Console export, and what it changed.
- [`recommendations.md`](recommendations.md) — prioritised follow-up work (P0/P1/P2).

Language conventions for writing code — adding a locale, adding a key — are in
[`../frontend/i18n.md`](../frontend/i18n.md).

## Discovery requirements

1. **Server-render public content.** Crawlers and readers without JavaScript
   need the initial HTML to contain the page's title, content and links.
2. **Expose the public catalog.** The [sitemap](crawling.md) covers every
   non-deprecated plugin in its eligible languages, including plugins that
   have no external links. Markdown listings and the API provide additional
   ways to reach the same catalog.
3. **Give each language a URL.** The site honors an explicit preference
   cookie on bare HTML visits. See [URL strategy](url-strategy.md).

## The shape of it

| Concern | Where it lives |
|---|---|
| Locale registry, catalogs, `translate` | `frontend/src/shared/config/i18n/` |
| URL prefixing, canonical redirects | `frontend/src/shared/config/i18n/path.ts` |
| Head tags: canonical, hreflang, OG, Twitter | `frontend/src/shared/lib/seo/meta.ts` |
| schema.org nodes (site, breadcrumb, collection, article) | `frontend/src/shared/lib/seo/structured-data.ts` |
| schema.org node for an artifact | `frontend/src/entities/artifact/lib/artifact-ld.ts` |
| robots.txt, ads.txt, sitemaps, llms.txt | `frontend/src/pages/seo/` |
| Markdown representations and negotiation | `frontend/src/pages/markdown/` |
| Discovery headers | `frontend/src/shared/api/agent-discovery.ts` |
| Sitemap read model | `backend/src/application/use-case/list-sitemap-entries.ts` |
| Social card generator | `frontend/scripts/build-og-image.mjs` |
| Per-artifact social card, README badge | `frontend/src/pages/artifact-og/`, `frontend/src/pages/artifact-badge/` |

Every page's `meta` export calls `pageMeta`, which emits the complete head set
in one call. React Router replaces the whole descriptor array per route rather
than merging it, so a page that hand-writes a `title` silently drops whatever
the root set — building the full set in one function is what prevents a page
shipping a title with no canonical, or a canonical with no alternates.

The Open Graph set includes a localized title, description, locale and image
alternative, plus the image MIME type and exact dimensions. Twitter receives
the equivalent large-card fields. The shared bitmap itself is language-neutral;
the surrounding metadata is the localized information a preview consumer reads.

## Verifying a change

```sh
pnpm run typecheck
pnpm run test          # locale parity, meta builders, sitemap serialisation
pnpm run dev
```

Check the local responses.

```sh
origin=http://localhost:5173
curl -s "$origin"/robots.txt
curl -s "$origin"/ads.txt
curl -s "$origin"/llms.txt
curl -s "$origin"/docs/llms.txt
curl -s "$origin"/blog/llms.txt
curl -s "$origin"/docs/cli.md | head
curl -s "$origin"/blog/harness/v0-1-2-alpha-1.md | head
curl -s "$origin"/sitemap.xml
curl -s "$origin"/sitemaps/artifacts/0.xml | head
curl -sI "$origin"/sitemaps/artifacts/0   # expect 301 → /sitemaps/artifacts/0.xml
curl -sI "$origin"/en/browse            # expect 301 → /browse
curl -s "$origin"/ja/kind/skill | grep -Ei 'canonical|hreflang|<html'
```
