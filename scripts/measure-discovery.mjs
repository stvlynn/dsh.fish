// Read-only probe against the seeded e2e catalog. Prints one JSON sample.
// node scripts/measure-discovery.mjs http://localhost:5173 [--client frontend/build/client] [--live]
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { gzipSync } from 'node:zlib'
import { chromium } from '@playwright/test'

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { client: { type: 'string' }, live: { type: 'boolean' } },
})
const { origin } = new URL(positionals[0] ?? 'http://localhost:5173')
const viewport = { width: 1280, height: 900 }
const cookie = { name: 'community', value: 'discord.x.feedback', url: origin }

function size(data) {
  return { bytes: Buffer.byteLength(data), gzipBytes: gzipSync(data).length }
}

// React Router includes transitive static imports. Compress each unique file
// separately, without executing the manifest or counting lazy chunks.
function routeAssets(client) {
  const assets = join(client, 'assets')
  const files = readdirSync(assets).filter(name => /^manifest-[a-f0-9]+\.js$/.test(name))
  if (files.length !== 1) throw new Error('Expected one React Router manifest in ' + assets)
  const source = readFileSync(join(assets, files[0]), 'utf8')
  const { entry, routes, version } = JSON.parse(
    source.replace(/^window\.__reactRouterManifest=/, '').replace(/;$/, ''),
  )
  function total(paths) {
    const unique = new Set(paths.map(path => path.split('#')[0]))
    const sums = { files: unique.size, bytes: 0, gzipBytes: 0 }
    for (const path of unique) {
      const file = size(readFileSync(join(client, path)))
      sums.bytes += file.bytes
      sums.gzipBytes += file.gzipBytes
    }
    return sums
  }
  const result = { version }
  for (const name of ['home', 'browse', 'artifact-detail']) {
    const chunks = [entry, routes.root, routes['pages/' + name + '/' + name + '-page']]
    result[name] = {
      js: total(chunks.flatMap(chunk => [chunk.module, ...chunk.imports])),
      css: total(chunks.flatMap(chunk => chunk.css)),
    }
  }
  return result
}

async function documentSample(browser, path, live) {
  const context = await browser.newContext({
    viewport, javaScriptEnabled: live, locale: 'en-US', timezoneId: 'UTC', serviceWorkers: 'block',
  })
  await context.addCookies([cookie])
  await context.route('**/*', route => {
    const req = route.request()
    const url = new URL(req.url())
    return req.method() === 'GET' && url.origin === origin && !url.pathname.endsWith('/install-plan')
      ? route.continue()
      : route.abort()
  })
  const page = await context.newPage()
  if (live) await page.addInitScript(() => {
    new PerformanceObserver(list => {
      globalThis.lastPaint = list.getEntries().at(-1).startTime
    }).observe({ type: 'largest-contentful-paint', buffered: true })
  })
  const response = await page.goto(origin + path, { timeout: 60000 })
  if (response.status() !== 200 || page.url() !== origin + path) {
    throw new Error(path + ' returned ' + response.status() + ' at ' + page.url())
  }
  // Fixed observation window, not a field measurement. Sample after transitions.
  if (live) await page.waitForTimeout(1000)
  const report = await page.evaluate(live => {
    const { document, performance } = globalThis
    const all = selector => [...document.querySelectorAll(selector)]
    const links = all('main a[href^="/a/"]')
    // Playwright considers opacity:0 visible. Chromium can check the complete
    // ancestor chain including opacity. Count the full page, including below the fold.
    const visible = links.filter(link =>
      link.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
    )
    return {
      cards: new Set(links.map(link => link.pathname)).size,
      visibleCards: new Set(visible.map(link => link.pathname)).size,
      mainTextBytes: new TextEncoder().encode(document.querySelector('main').innerText).length,
      canonical: all('head link[rel=canonical]').map(link => link.href),
      hreflang: all('head link[hreflang]').map(link => link.hreflang),
      jsonLd: all('script[type="application/ld+json"]').map(tag =>
        JSON.parse(tag.textContent)['@type'],
      ),
      ...(live && {
        ttfbMs: performance.getEntriesByType('navigation')[0].responseStart,
        fcpMs: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null,
        lcpMs: globalThis.lastPaint ?? null,
      }),
    }
  }, live)
  const html = size(await response.body())
  await context.close()
  return { html, ...report }
}

// Do not call /install-plan. Search for the seeded plugin and check the
// server-generated preview in Markdown without executing the returned commands.
async function agentSample() {
  function get(path, accept) {
    return fetch(origin + path, {
      headers: { accept, cookie: cookie.name + '=' + cookie.value },
      redirect: 'error', signal: AbortSignal.timeout(60000),
    })
  }
  function isMarkdown(response) {
    return response.ok && /^text\/markdown\b/i.test(response.headers.get('content-type'))
  }
  const search = await get('/api/v1/artifacts?q=postgres', 'application/json')
  if (!search.ok) throw new Error('Search returned ' + search.status)
  const result = (await search.json()).items.find(item => item.id === 'dsh-postgres-mcp')
  if (!result) throw new Error('Missing dsh-postgres-mcp in seeded search results')
  const preview = '/a/' + result.id + '?profile=web'
  const markdown = {}
  const checks = {}
  const paths = [
    '/', '/browse', '/for/code-review', '/ja/for/code-review', '/browse?topic=code-review', preview,
  ]
  for (const path of paths) {
    const response = await get(path, 'text/markdown')
    const text = await response.text()
    const supported = isMarkdown(response)
    const url = new URL(path, origin)
    const alias = (path === '/' ? '/index' : url.pathname) + '.md' + url.search
    const direct = await get(alias, '*/*')
    const directText = await direct.text()
    markdown[path] = {
      supported,
      aliasMatches: supported && isMarkdown(direct) && directText === text,
      aliasNoIndex: isMarkdown(direct) && /\bnoindex\b/i.test(direct.headers.get('x-robots-tag')),
      ...(supported && size(text)),
    }
    if (path === '/browse') {
      checks.linksToMarkdownDetail = supported && text.includes('/a/' + result.id + '.md)')
    }
    if (path === '/browse?topic=code-review') {
      checks.topicExcludesPostgres = supported && !text.includes('/a/' + result.id)
    }
    if (path === preview) {
      const commands = text.match(/^npx @dsh-fish\/cli add .*$/gm) ?? []
      checks.matchesSource = supported &&
        result.sourceUrl === 'https://github.com/acme/postgres-mcp' && text.includes(result.sourceUrl)
      checks.pinnedRevision = supported &&
        /^dsh plugin --profile web add github:acme\/postgres-mcp#[a-f0-9]{40}$/m.test(text)
      checks.uniqueProfileCommand = supported && commands.length === 1 &&
        commands[0] === 'npx @dsh-fish/cli add ' + result.id + ' --profile web'
      const html = await get(path, 'text/html')
      checks.alternateKeepsProfile = html.ok && html.headers.get('link')?.includes(alias) === true
      await html.arrayBuffer()
    }
  }
  return { markdown, checks }
}

const report = { origin, viewport, noScript: {} }
if (values.client) report.staticAssets = routeAssets(values.client)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH })
try {
  report.chromium = browser.version()
  for (const path of ['/', '/browse']) {
    report.noScript[path] = await documentSample(browser, path, false)
    if (values.live) {
      report.live ??= {}
      report.live[path] = await documentSample(browser, path, true)
    }
  }
  report.agent = await agentSample()
  console.log(JSON.stringify(report, null, 2))
} finally {
  await browser.close()
}
