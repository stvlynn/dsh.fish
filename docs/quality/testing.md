# Testing

## Test pyramid

1. **Unit tests** — fast, isolated tests for domain logic and pure functions.
2. **Integration tests** — verify repositories, external-service clients, and API endpoints against real or test doubles.
3. **End-to-end tests** — verify critical user journeys through the full stack.

## Unit tests

- Place unit tests next to the source file or in a `__tests__` directory.
- Test domain invariants and edge cases thoroughly.
- Do not test framework code.
- Stream display-clock tests (`frontend/src/shared/lib/stream-display-clock.test.ts`)
  pin grapheme boundaries, 60 Hz vs 120 Hz wall-clock progress, leftover budget,
  terminate flush, and the 4,096 / 512 caps. They do not drive `requestAnimationFrame`.
- AdSense tests (`frontend/src/shared/lib/adsense/adsense.test.tsx`) pin the
  official adsbygoogle URL, `crossorigin="anonymous"`, the ads.txt DIRECT
  record, and that a malformed publisher ID cannot be interpolated.
- Device-grant tests (`frontend/src/shared/api/device-grant.test.ts`) pin that
  `/device` claims a user code via `GET /api/auth/device` before approve/deny,
  and that an unclaimed approve is a failure (`DEVICE_CODE_NOT_CLAIMED`).
  Browser tests change the code while a claim is in flight to verify that
  stale results cannot restore consent. Domain tests cover administrators
  and members on both channels. Device grants can submit reviews. Admin
  actions, publication and ownership claims require a browser session.
- Device-token redemption (`backend/src/infrastructure/auth/d1-safe-consume.test.ts`)
  pins that `consumeOne` is find-then-delete by id: D1 refuses Better Auth's
  drizzle `DELETE … WHERE id IN (SELECT id FROM same table)` subquery, which is
  what left the plugin waiting after a successful Authorize. Bearer lookup
  (`request-session.test.ts`) pins that `Authorization: Bearer <access_token>`
  uses the raw session token, not a signed cookie. The plugin settings API
  (`packages/dsh-plugin-hub/src/http.test.ts`) surfaces a poll failure on
  `GET /state` instead of keeping the waiting copy, and HubSection replaces
  waiting with that error so Sign in is offered again. HubSection also pins
  stale-search cancellation, retry and reset, a keyboard-accessible README
  dialog, explicit build-script consent and shared install state across tabs.
  It checks the signed-in avatar tooltip and Check for updates for a newer
  `@dsh-fish/hub`. MarkdownView pins headings, badges, fences, lists and
  tables. `/detail` forwards `locale` and returns `readmeMarkdown`.

## Integration tests

- Use a test database or in-memory equivalent.
- Reset state between tests.
- Test the boundary between layers (e.g., repository mapping).

README localization tests cover three boundaries without calling a paid model:

- ingestion and ownership-verified submission schedule localization only after
  a catalog write with a non-empty README;
- the detail use case serves generated README/summary prose still on the row,
  including a previous completed body while its replacement is pending;
- the shared chat client verifies LM Studio compatibility and the pinned OpenCode
  free-model endpoint, protected literals, explicit quota failures, and full target
  language name and Markdown-preservation instruction, and rejects unsupported
  locales, empty output and failed responses;
- the Markdown splitter bounds model input, preserves source bytes before
  translation and excludes fenced code; the deterministic four-way shard
  function bounds model concurrency;
- the stock backfill advances durable pages, becomes a no-op when complete,
  never advances its cursor after a scheduling failure, and reschedules stale
  terminal failures; its D1 retry query is restricted to current locales and
  detects a missing current summary locale;
- the schema test pins the D1 table to its migration and journal entry.

`wrangler types` and `wrangler deploy --dry-run` validate the real Agent
binding and Cron configuration. A bounded live request verifies production-key
and model availability; model quality remains an operational evaluation, not a
deterministic unit test.

### MySQL repository validation

[mysql-artifact-repository.test.ts](../../backend/src/infrastructure/persistence/mysql-artifact-repository.test.ts)
runs 21 SQL/mock checks across the six MySQL repositories using real Drizzle
builders with distinct pool/transaction driver mocks. It pins transaction query
ownership and rollback, localized document mappings/invalidation, install rank
assignment order/grouping, retained translation bodies, review timestamps,
submission decisions and contiguous source-hash-isolated chunks.

[mysql-artifact-repository.node.test.ts](../../backend/src/infrastructure/persistence/mysql-artifact-repository.node.test.ts)
is opt-in and otherwise skips its seven tests. It requires an already migrated,
authorized **isolated** `dsh_fish_validation` schema; it must never target the
production `dsh_fish` database. The test process alone reads `MYSQL_TEST_CONFIG`
internally, uses only its validation `user`/`password`, fixes the target database,
and asserts `SELECT database()`. Do not inspect or print credential files during
normal source review or put their contents in logs.

```sh
pnpm --filter @dsh-fish/backend test src/infrastructure/persistence/mysql-artifact-repository.test.ts
MYSQL_TEST_CONFIG=/Users/steven/.config/dsh-fish/mysql-validation.json \
  pnpm --filter @dsh-fish/backend test src/infrastructure/persistence/mysql-artifact-repository.node.test.ts
pnpm --filter @dsh-fish/backend typecheck
```

The supplied configuration has `host`, `port`, `user`, `password`, an absolute
CA-file path `ca`, and `tls_server_name`. TLS is mandatory with CA verification,
`rejectUnauthorized: true` and `verifyIdentity: true`. To avoid mysql2 omitting
SNI for IP literals, the client uses the DNS TLS name as `host` while its stream
opens the socket to the configured IP/port. Never retry over plaintext. This
validates the gateway TLS leg, not the unencrypted final private-network hop.

The real suite covers NULL/JSON/epoch/NUL round-trips, English and Chinese ngram
search, catalog/sitemap behavior, concurrent installs/metrics and rollback,
reviews/submissions, prior generated prose, complete localized upserts, and
resumable chunks. Each test creates unique UUID-scoped fixtures and deletes only
its own rows afterward; it does not create/drop schemas or truncate shared tables.
Do not run fixtures while the operator is importing or verifying the complete
snapshot into that validation schema. Passing these tests is not production
cutover approval, relevance parity or a load benchmark.

The opt-in [auth integration suite](../../backend/src/infrastructure/auth/auth-mysql.node.test.ts)
uses the same isolated TLS configuration and memory-only KV. Five real tests verify
user/session epoch dates, cold-cache signed cookie and bearer reads, device grant
issue/expiry/single redemption, and concurrent verification consumption. MySQL
explicitly persists sessions and verification data in the database; keep the
production KV binding and signing secret unchanged. Only UUID-scoped fixtures
are cleaned up. Run it with `MYSQL_TEST_CONFIG` and the same no-overlap rule.

Runtime lifecycle tests additionally pin async container opening, disposal after
streams/background work, independent Agent invocation persistence, maintenance
before auth/cache access, and explicitly resumed serial cron work. Migration and
deployment checks follow the [cutover runbook](../operations/mysql-migration.md):
MySQL-selected deployment runs the checksum-ledger MySQL migration rather than D1
migrations. Full import acceptance requires all 17 table counts and canonical
primary-key-ordered SHA-256 comparisons, not just passing fixture tests.

The backend test command also runs `node --test scripts/migrate-mysql.test.mjs`,
so GitHub CI exercises numbered migration ordering, checksum/incomplete-history
rejection, TLS/environment validation, advisory locking and fail-closed deploy
behavior without accessing production credentials or databases.

## VPS runtime checks

Run `pnpm run build:vps` in CI as well as the Worker build. New tests cover
Redis TTL/error semantics, shared translation recovery, and catalog admission
ownership/release. Deployment acceptance additionally checks MySQL/Redis
readiness, signed-cookie/bearer continuity, OAuth initialization, device grants,
multilingual SSR/search, PNG generation, streaming and graceful shutdown.
Production probes are bounded; write fixtures use an isolated validation schema.

### Catalog admission

Unit tests pin the facet bound (`facet-bounds.test.ts`, and `SearchArtifacts`
refusing before the repository is called). They also pin request classification
(`admission-class.test.ts`, including the fetch metadata Chromium actually
sends) and the lease lifecycle (`admission.test.ts`). A mocked store cannot show
that the Lua script refills from Redis time, keeps the classes apart, lends only
one way and holds one slot, so `admission.redis.test.ts` runs the real script.
It is opt-in, and refuses any host that is not loopback because it flushes the
database:

```sh
docker run -d --name dsh-admission-redis -p 127.0.0.1:56379:6379 redis:7.4-alpine
ADMISSION_TEST_REDIS_URL=redis://127.0.0.1:56379 \
  pnpm --filter @dsh-fish/frontend exec vitest run server/admission.redis.test.ts
```

`e2e/catalog-pagination/facet-bounds.spec.ts` covers the browser contract: the
rail stops linking past the bound, an over-bound URL is a 404 (400 from the API),
equal selections produce equal URLs, and a hydrated rail toggles by client
navigation rather than a document load.

Changes to admission capacity should be load-tested before release, with old and
new code side by side. The harness used for the current values ran the production
`nginx.conf`, real Redis 7.4, and a simulated one-core database sampling the
production latency distribution. It drove the captured crawler requests plus
simulated readers. Its results are recorded in
[`vps-deployment.md`](../operations/vps-deployment.md#local-stress-results).

`pnpm run test:origin-cache` is an opt-in Docker regression suite. Pull
`nginx:1.28-alpine` first; the suite does not change production configuration.
It copies the real origin config into a unique ephemeral container and replaces
only the upstream transport and simulated trusted proxy. It verifies per-URL
miss coalescing, finite stale windows under continuous access, warm-to-404 and
privacy-policy transitions, upstream refusal/recovery, credential bypass,
representation isolation and uncached API/data responses. Temporary containers
and files are cleaned even on test failure.

## End-to-end tests

- Cover the most important user journeys only.
- Keep them stable and fast enough to run in CI.
- Use deterministic test data.

`pnpm run test:e2e` runs Playwright. Its harness generates an ignored
`frontend/.generated-e2e.wrangler.jsonc` next to the production config, preserving
relative paths while selecting local D1, removing Hyperdrive, enabling fixture
reads/writes and keeping cron paused. Vite and the seed CLI use that same file;
production builds do not set `DSH_E2E_WORKER_CONFIG` and retain MySQL. No production
MySQL credentials are needed or passed to PR/E2E jobs. Fixture inserts are followed
by rebuilding the four facet projections from the authoritative D1 migration
statements, so a clean database does not retain the zero counts created before
seeding. Node contract tests check both storage isolation and the fresh-database
facet refresh as part of `pnpm run test`. Project groups share one config:
**Product docs** (`e2e/docs/`) covers the Fumadocs section at one desktop
viewport (1280×900) and one phone (Pixel 7). It asserts the sidebar, nested
guides, live scoring, sidebar filter, indexable Japanese MDX, controlled video
with a localized transcript, `/docs/search` JSON (not `/api/search`),
localized `Accept: text/markdown`, and the llms.txt v2 surface
(`e2e/docs/llms-txt.spec.ts`): `/llms.txt`, `/docs/llms.txt`,
`/docs/llms-full.txt`, `.md` aliases, covering `describedby` headers, and that
every markdown link in the docs index is fetchable. Unit tests also require
every guide to have a physical file in every public locale. Fold
screenshots are written for inspection; they are not visual baselines.

**Editorial blog** (`e2e/blog/`) covers the Fumadocs collection at one desktop
viewport (1280×900). It asserts the series nav, a filtered series landing, a
post with TOC and `BlogPosting` JSON-LD, indexable Japanese MDX, localized
`Accept: text/markdown`, `/blog/llms.txt`, and `/blog/feed.xml`. Unit tests
also require every post to have a physical file in every public locale.

**Plugin-detail markdown** is an exception to "journeys only": a third-party
readme is the unique content of `/a/:id`, and its layout is resolution-dependent.
The suite runs against the real SSR app at six device sizes (iPhone SE 320,
Galaxy S8 360, iPhone SE 3rd gen 375, Pixel 7 412, iPhone 14 Pro Max 430,
iPad Mini 768). It seeds a kitchen-sink readme onto the local D1
`dsh-postgres-mcp` row so tables, fences, images and long tokens are present
to measure.

The tests assert:

- GFM structure (demoted headings, tables, fences, task lists) and that raw
  HTML never reaches the DOM.
- The _page_ does not scroll sideways; wide tables and fences scroll inside
  themselves.
- A 1600px screenshot shrinks to the column; inline badges stay inline.
- Below the `lg` breakpoint the install panel, README badge and reviews
  stack under the readme. Above it, those three sit as rail cards beside
  the readme; reviews is always in that rail, empty or not.

Visual baselines of the first fold are stored for iPhone SE (3rd gen) and Pixel 7.
The clip is the `#readme` box after `scrollIntoView({ block: 'start' })` — the
element is taller than a phone viewport, so `scrollIntoViewIfNeeded` can land
on the bottom of the article instead of the fold. Update baselines with
`pnpm exec playwright test --update-snapshots`.

Device projects force Chromium (`defaultBrowserType: 'chromium'`). Playwright's
iPhone presets default to WebKit; CI only installs Chromium, and the suite is
asserting CSS-pixel layout, not engine differences.

**Catalog-card Social preview** (`e2e/catalog-og/`) is a fixture page that uses
the same `--artifact-og-*` tokens as `app.css`. Playwright fulfills
`/og-card-preview.html` and its PNGs from that folder. The preview reads the
registry’s light and dark Ocean colors. It asserts
image opacity, blur and title contrast, and writes treatment screenshots. Run
that project alone with `pnpm exec playwright test --project=catalog-og`.

**Icon system** (`e2e/icons/`) is split by pointer rather than by width, because
most of it needs the navigation bar that is hidden below `md` while the menu toggle
and the 44px hit areas only exist under a coarse pointer. `icons` runs at
1280×900; `icons-touch` runs on one phone — a hit area is CSS pixels and does not
vary with the viewport, so the readme suite's device matrix is not repeated.

Marks are compared as the path data read out of the served document, never against
a path the test knows (`e2e/lib/icons.ts`). Two renderings of one glyph at one
weight match; anything else does not. A library upgrade that redraws nothing a
reader can see therefore does not fail the suite.

The suite asserts what only a browser can show:

- One contract reached the page: every icon with a non-zero box is on Phosphor's
  256-unit grid, in `currentColor`, and hidden from assistive technology. GitHub
  and Discord are official brand paths scaled onto that grid, not Phosphor
  redraws.
- A selected state changes the drawing and not merely the colour.
- The same fact wears the same mark everywhere a reader meets it.
- The footer covers the whole taxonomy in one page, with every mark distinct and
  none shared between kinds and categories.
- The outbound links — the source repository and the Discord community — carry
  their own mark in the bar and in the footer, and open in a new tab.
- Icon-only controls reach 40px on a mouse and 44px on a thumb without stealing
  each other's clicks.

Interactions wait on hydration before clicking: `domcontentloaded` returns while
the page is still the server's HTML, and the theme and menu toggles only know their
state after an effect. `awaitHydration` waits for the `data-hydrated` attribute
set by the app's first effect. Anonymous sign-in links now ship in the HTML.
The `public-session` project checks anonymous navigation, tab resume and stale
credentials. The clipboard is stubbed, because headless
Chromium's is unreliable and the subject is the mark that swaps after a successful
write.

**Community toasts** (`e2e/community-toasts/`) runs at 1280×900, once. The deck is
fixed to one corner at one width, so the readme suite's device matrix would assert
the same thing six times.

The unit test (`widgets/community-toasts/model/dismissal.test.ts`) proves the
cookie can be read back. What only a browser can show is the rest:

- Three cards are painted but only one is readable: one link, one dismiss
  control, and the two behind hidden from assistive technology.
- Peeling the deck offers each destination in turn — Discord, the maintainer's
  feed, then a `mailto:` — and the two off-site ones open in their own tab with
  `noopener`.
- The maintainer's card asks for his GitHub portrait, stubbed so the suite stays
  off the network.
- Dismissing writes the cookie, and a reload comes back as a _shorter_ deck,
  because the loader never offered the retired card again. A reader who has
  closed all three gets no live region at all.
- The deck survives a client-side navigation without replaying its entrance.
- Copy follows the URL's language, region label included.
- A reader who asked for reduced motion is never displaced: every card's computed
  transform is identical at every sample across the entrance, the front card sits
  at the identity, and the cards behind still hold their own depth — the layering
  is a position, not an animation.

That last test emulates the preference with `page.emulateMedia` and asserts the
media query is in force before reading anything from it. Declaring it as a
`test.use` fixture is not enough to trust — a preference that silently failed to
apply would leave the test asserting the unreduced path and passing anyway.

**Artifact ask** (`e2e/artifact-ask/`) is 1280×900 plus Pixel 7 — the same split
as community-toasts / icons-touch, not the six-width readme matrix. The Worker
under test has `ARTIFACT_ASK_ENABLED=true` (written into `.dev.vars` **before**
the Worker boots); Playwright fulfills
`**/api/v1/artifacts/*/ask` with an SSE fixture so **CI never hits Ada**
(`api.devin.ai`), and fulfills `https://deepwiki.com/**` so citation favicons
do not depend on that host. Each test waits for hydration and for
`data-ask-layout` (column vs sheet) before clicking the toggle: the split is an
effect, and opening too early puts the composer on the mobile sheet at 1280px.
Assertions: GitHub toggle vs npm absence; stream then
DeepWiki citation (the search URL; the favicon is decorative and CI stubs
`https://deepwiki.com/**` so a 403 there cannot drop the `<img>`); follow-up reuses `queryId`; 429 copy; right column vs bottom sheet;
`skipHtml` on a script delta; no transform drift under reduced motion; a
suggested opener redraws on shuffle and posts the question it displays.
A viewport change after sending a suggestion must preserve its answer,
the next draft and the follow-up query ID without another submission.
The thread, display clock and proxy tests use fake streams and sockets
to exercise cancellation, interrupted answers and delayed responses.

Limiter load tests live in
`backend/src/infrastructure/ask/kv-ask-rate-limiter.load.test.ts` against a
fake Ada. The live probe (`scripts/ada-live-probe.ts`) is ops-only, gated on
`LIVE_ADA_PROBE=1`, capped at 20 Fast requests, and is not a GitHub Actions job.

The search palette tests exercise keyboard selection of service-ranked
results, focus restoration, empty and failed searches, and switching
languages with a filter, fragment and a saved theme. With scripting
disabled, the recovery tests verify the HTTP status, title, `noindex`
and machine-readable destinations for both a missing plugin and an
unknown route. Run them against a production Node build too, since its
domain and page modules can be bundled separately.

Pagination is covered end to end in `e2e/catalog-pagination/`. The shared seed
stays one row per kind; the e2e D1 then inserts twenty filler bundles so
`/browse` (page size 24) has a second page. The suite hits `GET /api/v1/artifacts`
with `limit`/`offset` (disjoint slices, stored `popularity` order) and clicks
the real prev/next anchors. The widget's caret/affordance cases stay in the
unit test. The same project covers the category taxonomy: retired `/category/*`
slugs 301 onto the live ids, unknown ids 404, and an alias filter matches the
canonical browse id. `catalog-read-path.spec.ts` asserts home, `/api/v1/facets`,
and FTS text search (`q=PostgreSQL`) return 200 against that seed.

Install the browser once with `pnpm exec playwright install --with-deps chromium`.

### The DSH plugin and CLI (`pnpm run test:dsh`)

`e2e/dsh/` boots the built artifacts inside a real DeepSeek Harness. It exists
because the unit tests can only prove the plugin's own logic: whether the
published tarball actually loads is a property of DSH's loader, its bundle
compatibility gate, and its client module system, none of which a mock can
reproduce faithfully. So every step uses the harness's own code paths —
`dsh plugin add` to install, `dsh-app-boot`'s `loadProfile` to compose,
`profile-boot`'s `runProfile` to boot — and nothing is stubbed.

The suite packs `packages/dsh-plugin-hub` with `npm pack` (so `files` in the
manifest decides what is tested, not the working tree), installs the tarball
into a throwaway `$DSH_HOME`, and asserts:

- the tarball carries `lib/index.js`, `lib/install.js`, `lib/client.js` and
  `cordis.patch.yml`, and `lib/client.js` opens with `window.__ModuleLoader__.load({`
  — an ESM client bundle loads without registering and silently kills the
  settings UI;
- no manifest or built bundle names `@deepseek-ai/dsh-client-runtime`, which
  DSH 0.2.x removed;
- the built browser bundle registers both visible entry points — the
  `sidebar.panellist` rail icon and the `dsh-fish-market` main-column page — so
  a bundle that loads but appears nowhere fails here rather than silently;
- the launcher adds the bundle to `dsh.profile.bundles` itself, so the
  documented one-command install is true;
- the composed tree contains the `hub` row with its patch config, and
  `skippedBundles` is empty — a bundle whose `@deepseek-ai/dsh-*` peer ranges
  do not satisfy the running version is skipped at boot, and this is the only
  assertion that catches it;
- all nine `hub_*` tools exist on the live `ctx.tools`;
- the local web session uses DSH's own entry URL and cookies when required,
  with the launch URL omitted from test output. `GET /api/dsh-fish/state`
  reports the booted profile and an empty inventory. A missing artifact ID
  returns 400 before any registry lookup. An unknown route returns 404;
- the CLI builds, prints its version, lists an empty home as JSON, and refuses
  `--profile desktop` before spawning a package manager.

The suite needs a real `@deepseek-ai/dsh` installation: it resolves one from
`DSH_FISH_DSH_PACKAGE` (a `@deepseek-ai/dsh` package directory) or the `dsh` on
`PATH`, and fails loud when neither exists rather than skipping. It never
touches `~/.dsh`; each run gets a `mkdtemp` sandbox that is removed afterwards
behind a path guard. It does need the network, since installing the plugin's
dependencies goes through pnpm. DSH 0.4 creates a single-package workspace
for each profile. The test allows pnpm 9 to install into that workspace root
only in the sandbox launcher's child process. Build first:

```sh
pnpm --filter @dsh-fish/hub run build
pnpm --filter @dsh-fish/cli run build
pnpm run test:dsh
```


## Design tokens

`frontend/src/app/styles/palette.test.ts` resolves the registry’s Ocean
scale and its semantic aliases. The tests check sRGB gamut,
WCAG contrast for foregrounds, focus and primary actions, separation
between page, card and muted surfaces, and parity between explicit and
system dark mode. The catalog social-preview fixture shares this token
reader. Check the rendered site at mobile and desktop widths in both
themes after changes to the token mapping.

## Test data

- Use factories, not fixtures, for test data.
- Avoid shared mutable state between tests.

A factory shared by more than one test file lives beside the model it builds, named
`*.fixture.ts` so the Vitest `include` glob does not collect it as a suite. It must
be typed against the real contract — `artifact.fixture.ts` returns the backend's
`ArtifactSummaryDto`, so a renamed field breaks the typecheck there exactly as it
does in a component.

Nothing in the app may import a fixture.

## Naming

- Test descriptions should read like specifications: `it('rejects a negative amount')`.
- Group tests by behavior, not by method name.

## Coverage

- Aim for high coverage of domain and application layers.
- Do not chase 100% coverage at the expense of meaningful tests.
