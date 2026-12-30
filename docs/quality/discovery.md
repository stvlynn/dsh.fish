# Registry discovery measurements

The [research review](../seo/evidence.md) motivates three separate checks.
Can someone read the page with scripting disabled? Does a machine client
receive the right artifact and installation instructions? How much data
has to cross each boundary?

## Animated illustrations and Sunbeam icons

The same 26-entry fixture at `249ce1e` was served by the production React
Router build using the local database shim. Chromium 156 at 1280 × 900
found all 9 home cards and all 24 browse cards without scripting. All six
Markdown aliases matched their negotiated documents and carried `noindex`.
The six agent assertions passed, including the pinned revision and profile.

| Gzip bytes | Original `db4015f` | Raised `19b6f29` | Animated `249ce1e` |
|---|---:|---:|---:|
| Home JS | 265,184 | 164,468 | 172,849 |
| Browse JS | 267,977 | 166,272 | 174,288 |
| Plugin detail JS | 352,700 | 220,496 | 228,506 |
| Shared CSS | 12,842 | 17,938 | 19,490 |
| Home HTML | 20,521 | 20,092 | 19,943 |
| Browse HTML | 26,831 | 26,960 | 26,057 |

Motion adds 8,381 compressed bytes of initial JavaScript to the raised
home page and 1,552 bytes of shared CSS. Initial home JavaScript remains
34.8% below the original. Each icon is server-rendered. React registers
the motion styles after hydration when the user permits motion. The inline
SVGs add parsing work. The uncompressed HTML measures 150,065 bytes on
home and 252,636 on browse. Transfer sizes alone do not predict latency.

The [browser checks](../../e2e/catalog-pagination/art-motion.spec.ts) cover
a single 420w image request at phone width, a single additional 750w
request after resizing to desktop, keyboard control, off-screen suspension
and reduced motion. The [icon suite](../../e2e/icons/icon-system.spec.ts)
checks the search drawing on hover and keyboard focus and switches the
motion preference while the document stays open.

## Raised materials

The same 26-entry local fixture compares the original registry at
`db4015f`, Ocean at `5ae26ac` and the raised version. These sizes include
static imports and exclude lazy chunks. Each file is compressed separately.

| Gzip bytes | Original | Ocean | Raised Ocean | vs. original | vs. Ocean |
|---|---:|---:|---:|---:|---:|
| Home JS | 265,184 | 163,740 | 164,468 | -38.0% | +0.4% |
| Browse JS | 267,977 | 165,377 | 166,272 | -38.0% | +0.5% |
| Plugin detail JS | 352,700 | 219,965 | 220,496 | -37.5% | +0.2% |
| Shared CSS | 12,842 | 16,708 | 17,938 | +39.7% | +7.4% |
| Home HTML | 20,521 | 19,737 | 20,092 | -2.1% | +1.8% |
| Browse HTML | 26,831 | 26,460 | 26,960 | +0.5% | +1.9% |

The raised panels, fields and control states add 1,230 compressed bytes
of shared CSS over Ocean. Each route adds less than 1 KiB of static
JavaScript. The home and browse documents grow by 355 and 500 bytes.
The [copy comparison](copy.md) measures authored strings separately.

With scripting off, all 9 home cards and all 24 browse cards were visible.
Both pages retained one canonical and seven alternate links. The six
negotiated Markdown responses matched their aliases, each alias kept
`noindex`, and the six agent checks passed. Unknown routes and missing
plugins returned an HTML 404 with recovery links. A separate pass checked
home, browse and the Postgres detail with a web profile in all six languages.
The 18 direct Markdown aliases matched the negotiated responses and carried
`noindex`.

Six home locales fit at eight widths from 280 to 1920 CSS pixels.
A second pass disabled scripting and images for seven documents at
eleven widths, including a 75-character Russian search query. An early
read during a 1920-to-280 resize reported horizontal overflow on that query.
Four repeat measurements at 280 did not reproduce it. All 77 measurements
after page load, font readiness and two animation frames fit the viewport.

These measurements cover local transfer sizes and deterministic behavior.
Ranking, field latency and agent task success require independent measurements.

## Ocean update

The same production probe and fixtures compare the original site at
`db4015f`, the first redesign at `e0bea5e` and Ocean at `5ae26ac`. Negative
changes mean fewer bytes. The JavaScript totals include the route, shared
entry and static imports. They exclude on-demand chunks.

| Gzip bytes | Original | First redesign | Ocean | vs. original | vs. first redesign |
|---|---:|---:|---:|---:|---:|
| Home JS | 265,184 | 215,187 | 163,740 | -38.3% | -23.9% |
| Browse JS | 267,977 | 216,791 | 165,377 | -38.3% | -23.7% |
| Plugin detail JS | 352,700 | 295,293 | 219,965 | -37.6% | -25.5% |
| Shared CSS | 12,842 | 16,500 | 16,708 | +30.1% | +1.3% |
| Home HTML | 20,521 | 18,877 | 19,737 | -3.8% | +4.6% |
| Browse HTML | 26,831 | 25,411 | 26,460 | -1.4% | +4.1% |

The header uses a browser dialog and popover. The desktop Q&A transcript
and mobile gestures load only when used. CSS and native controls handle
the initial installation view, outlines and navigation. The increased
HTML since the first redesign includes language links, disclosure controls
and full text for truncated summaries. Shared CSS is 208 bytes larger
than in that redesign and 3,866 bytes larger than the original stylesheet.

With scripting disabled, all 9 home cards and 24 browse cards were visible.
Both documents had one canonical and seven alternate language links. All
six negotiated Markdown responses matched their aliases, all six aliases
carried `noindex`, and the six agent checks below still passed. A missing
plugin and an unknown route both returned 404 with recovery links in
the original HTML. This is deterministic protocol coverage. It does not
estimate search ranking or an agent's success rate on arbitrary tasks.

The new whale illustration weighs 16,442 or 40,570 bytes depending on
the selected source. The six [empty-state illustrations](../frontend/ui-patterns.md#empty-states)
are separate AVIFs, each under 14 KiB. They are absent from a populated
home page. On the English desktop home page the two WOFF2 requests
totaled 67,720 bytes, down from 116,540. Chromium requested only the
active language catalog on each non-English page. English was bundled.

All six localized home pages hydrated with the expected language,
canonical and seven alternates. At widths of 280, 320, 375, 390, 768,
1,024, 1,280 and 1,920 CSS pixels, all 48 checks found no document
overflow. On a 375-pixel screen with scripting disabled, the first
browse result started at 389 pixels, 44 pixels higher than in the first
redesign. The verified filter reduced the 24 visible results to two.

A second pass disabled scripts and images on seven paths covering browse,
a long search, detail, docs, blog, submission and a missing page. At 280,
320, 375, 639, 640, 767, 768, 1,023, 1,024, 1,280 and 1,920 pixels,
all 77 checks kept the document within the viewport. This check allows
local scrolling inside code blocks and tables. See the
[copy report](copy.md) for the separate text budget.

## Original comparison through `e0bea5e`

Compared with `db4015f`, using the same 26 live artifacts, Node 24.22.3,
Chromium 156, English, a 1,280 × 900 viewport and no saved session. The
browser counted unique detail links across the whole page, including links
below the fold. An invisible ancestor disqualifies the link. The code-review topic has no
matching entries in this seed, so its exclusion check covers false positives.
The [route tests](../../frontend/src/pages/markdown/markdown.test.ts) also
assert the filters sent to the search service.

| Check | Before | Sunbeam |
|---|---:|---:|
| Visible plugin cards on the home page with JS off | 0 / 9 | 9 / 9 |
| Visible plugin cards on the first browse page with JS off | 0 / 24 | 24 / 24 |
| Markdown routes with matching negotiated and direct responses | 4 / 6 | 6 / 6 |
| Direct Markdown responses marked `noindex` | 0 / 6 | 6 / 6 |
| Deterministic checks on links, filters, provenance and commands | 2 / 6 | 6 / 6 |

The previous server HTML contained the links at zero opacity until an
animation ran. Search engines that execute JavaScript may have seen them.
Both versions emit one canonical and seven alternate language links on the
two English pages. The new home page also describes its visible rails in
a single, ordered Schema.org `CollectionPage`.

The Markdown samples cover home, browse, English and Japanese code-review
topics, a filtered listing and a detail with `profile=web`. Each pair must
have matching Markdown bodies. The six additional checks require a Markdown
detail link, exclusion of an unrelated result, the right source URL, a pinned
revision, exactly one profile-aware CLI command and an alternate link that
retains the selected profile. No plugin is installed. Independent agent trials
would be needed to estimate task success in an LLM.

### Language and device checks

The production home page hydrated in English, Simplified and Traditional
Chinese, Japanese, Korean and Russian. In Chromium each page had its own
canonical, seven language links and zero horizontal overflow at viewport
widths of 320, 375, 390, 768, 1,024 and 1,280 pixels. On the 375-pixel
browse page with scripting disabled the first result began at 433 pixels.
Opening the filter list and following the verified link narrowed 24 cards
to the two verified records.

### Delivery costs

All byte figures below use gzip. The script compresses each unique static
asset in the React Router route manifest separately. Route sizes include
the shared entry and root. HTML includes server-rendered content and
serialized loader data.

| Payload | Before, bytes | Sunbeam, bytes | Change |
|---|---:|---:|---:|
| Home JS | 265,184 | 215,187 | -18.9% |
| Browse JS | 267,977 | 216,791 | -19.1% |
| Plugin detail JS | 352,700 | 295,293 | -16.3% |
| Shared CSS | 12,842 | 16,500 | +28.5% |
| Home HTML | 20,521 | 18,877 | -8.0% |
| Browse HTML | 26,831 | 25,411 | -5.3% |

The JS totals exclude async modules, fonts, images and separate translation
catalogs. English needs no extra language file. Other locales preload one
catalog. The new home illustration adds one of two AVIFs, roughly 17 or 42 KiB.
Fonts moved from Google Fonts to the same origin. On the English desktop
home page Chromium fetched 116,540 bytes of WOFF2, including a Cyrillic
subset for the language list. The AVIF contributed 42,883 bytes.
Third-party requests in both builds were
blocked in this sample, so a complete transfer-size comparison would be
misleading. Compare full waterfalls and field performance after deployment.

## Database reads

The [sitemap index](../seo/crawling.md) previously materialized the first
1,000 artifacts to determine the number of files. With 1,000 live records
and no translations, 1,001 result rows crossed the driver boundary. A single
`COUNT(*)` now returns one row. The test uses the real migrations in
in-memory SQLite through the D1 adapter and a separate MySQL driver mock.
This 1,001-fold reduction concerns returned rows only. It says nothing about
rows scanned, end-to-end latency or search traffic.

A detail lookup now shares one resolved artifact with reviews and the install
preview. Previously HTML looked it up three times and Markdown twice.
[GetArtifactDetail tests](../../backend/src/application/use-case/get-artifact-detail.test.ts)
cover the shared read and errors.

## Repeat the checks

Use a clean checkout per revision. Install the pinned dependencies and
Chromium, then build each revision with the same production settings.

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm build:vps
node --experimental-strip-types e2e/dev-server.ts
```

In another terminal, run the [probe](../../scripts/measure-discovery.mjs).
Use the new script against both revisions, pointing `--client` at the matching
production output. A locally installed Chromium can be selected with
`CHROMIUM_EXECUTABLE_PATH`.

```sh
node scripts/measure-discovery.mjs http://localhost:5173 --client frontend/build/client
pnpm exec playwright test --project=catalog-pagination --project=public-session
pnpm exec playwright test --project=docs e2e/docs/llms-txt.spec.ts
pnpm --filter @dsh-fish/backend exec vitest run catalog-facet-counts.node.test.ts mysql-artifact-repository.test.ts
```

The dev server reproduces the seeded discovery checks. Its HTML includes
development tooling. To compare exact HTML sizes, serve both production
SSR builds with the same seeds and flags. This sample ran the production
site handler over the test D1 shim, applying all migrations, the standard
local seed, the long README, the pagination fillers and rebuilt facets.
KV reads missed, and no production databases, CDN, analytics or ads were used.
The optional `--live` flag samples one navigation with JavaScript enabled.
Timing from a single local navigation is too noisy to use as a speedup.

Compare equivalent queries and route cohorts in [Search Console](../seo/search-console.md)
after release. Report impressions, click-through rate and indexed URLs
separately from p75 LCP, INP and CLS. There is no measured production
multiplier here.
