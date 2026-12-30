// The load container shares the throwaway app's network namespace. Only GET
// requests on its two loopback listeners are allowed. Never follow a redirect.
import assert from 'node:assert/strict'
import { get } from 'node:http'
import { setTimeout as sleep } from 'node:timers/promises'
import { performance } from 'node:perf_hooks'

const APP = 3000
const PROXY = 8080
const HTML = 'text/html'
const JSON_TYPE = 'application/json'
const MD = 'text/markdown'
// Nginx includes $host in the cache key. Give each run a cold namespace
// even when repeating the driver on the same local stack.
const proxyHost = crypto.randomUUID() + '.localhost'

const home = { path: '/', type: HTML, cards: 9 }
const ready = { path: '/api/ready', type: JSON_TYPE, check: data => data.status === 'ready' }
const pages = [
  home,
  { path: '/browse', type: HTML, cards: 24 },
  { path: '/api/v1/artifacts', type: JSON_TYPE, check: data => data.total === 1000 && data.items.length > 0 },
  { path: '/a/dsh-postgres-mcp', type: HTML, contains: 'Postgres MCP' },
  { path: '/a/dsh-postgres-mcp?profile=web', type: MD, contains: '--profile web' },
  { path: '/api/v1/facets', type: JSON_TYPE, check: data => data.kinds.reduce((n, k) => n + k.count, 0) === 1000 },
  { path: '/zh-CN/browse', type: HTML, cards: 24 },
  ready,
]
const documentSearch = { path: '/browse?q=postgres', type: HTML, contains: 'data-artifact-id="dsh-postgres-mcp"' }
const interactiveSearch = {
  path: '/api/v1/artifacts?q=postgres',
  type: JSON_TYPE,
  check: data => data.items.some(item => item.id === 'dsh-postgres-mcp'),
}

function request(route, port) {
  const { path, type, cookie } = route
  const headers = { accept: type, ...(cookie && { cookie }) }
  if (port === PROXY) headers.host = proxyHost
  const signal = AbortSignal.timeout(12_000)
  return new Promise((resolve, reject) => {
    get({ hostname: '127.0.0.1', port, path, headers, signal }, response => {
      response.setEncoding('utf8')
      let body = ''
      response.on('data', chunk => { body += chunk })
      response.on('error', reject)
      response.on('end', () => resolve({ status: response.statusCode, headers: response.headers, body }))
    }).on('error', reject)
  })
}

export function validate(route, response, limit) {
  const { status, headers, body } = response
  if (status === 429 && limit) {
    if (limit !== 'nginx') {
      assert.equal(headers['retry-after'], '1')
      assert.equal(headers['cache-control'], 'no-store')
      assert.ok(['no-tokens', 'slot-busy'].some(reason => headers['x-catalog-admission'] === limit + ';' + reason))
    }
    return
  }
  assert.equal(status, 200)
  assert.equal(headers['content-type']?.split(';')[0], route.type)
  if (route.cards) assert.equal(body.split('data-artifact-id="').length - 1, route.cards)
  if (route.contains) assert.ok(body.includes(route.contains))
  if (route.check) assert.ok(route.check(JSON.parse(body)))
  if (route.cache) assert.equal(headers['x-origin-cache'], route.cache)
}

export function summarize(samples, elapsed) {
  const times = samples.map(row => row.ms).sort((a, b) => a - b)
  const quantile = p => Math.round(times[Math.ceil(p * times.length) - 1])
  return {
    requests: samples.length,
    ok: samples.filter(row => row.status === 200 && !row.error).length,
    limited: samples.filter(row => row.status === 429 && !row.error).length,
    serverErrors: samples.filter(row => row.status >= 500).length,
    failures: samples.filter(row => row.error).length,
    requestsPerSecond: Number((1000 * samples.length / elapsed).toFixed(1)),
    p50Ms: quantile(0.5), p95Ms: quantile(0.95), p99Ms: quantile(0.99),
  }
}

// Closed loop. Wait for the complete payload before issuing the next GET.
async function stage(name, routes, workers, count, { port = APP, limit } = {}) {
  let index = 0
  const samples = []
  const start = performance.now()
  async function work() {
    while (index < count) {
      const route = routes[index++ % routes.length]
      const sent = performance.now()
      let response
      let error
      try {
        response = await request(route, port)
        validate(route, response, limit)
      } catch (cause) {
        error = route.path + ' ' + cause.message
      }
      samples.push({
        status: response?.status,
        cache: response?.headers['x-origin-cache'],
        ms: performance.now() - sent,
        error,
      })
    }
  }
  await Promise.all(Array.from({ length: workers }, work))
  const result = summarize(samples, performance.now() - start)
  console.log(JSON.stringify({ name, workers, ...result }))
  assert.equal(result.failures, 0, samples.find(row => row.error)?.error)
  if (limit) {
    assert.ok(result.ok > 0, name + ' refused every request')
    assert.ok(result.limited > 0, name + ' did not reach admission limits')
  }
  return samples
}

async function run() {
  // The driver is intentionally unusable as a host-side URL load generator.
  assert.equal(process.env.DSH_LOAD_PROJECT, 'isolated')
  assert.equal(process.argv.length, 2)
  await stage('warmup', pages, 1, 8)
  for (const workers of [1, 4, 8, 16]) {
    await stage('mixed', pages, workers, workers * 16)
  }

  await stage('document burst', [documentSearch], 12, 48, { limit: 'document' })
  await stage('interactive reserve', [interactiveSearch], 1, 1)
  await stage('interactive burst', [interactiveSearch], 12, 48, { limit: 'interactive' })
  await sleep(1250)
  await stage('origin recovery', [ready, documentSearch, interactiveSearch], 1, 3)

  // Verify one upstream miss per representation plus credential isolation.
  const cold = await stage('cold cache', [home], 8, 8, { port: PROXY })
  assert.equal(cold.filter(row => row.cache === 'MISS').length, 1)
  assert.equal(cold.filter(row => row.cache === 'HIT').length, 7)
  const markdown = { path: '/', type: MD, contains: 'dsh-postgres-mcp' }
  await stage('variants', [
    { ...markdown, cache: 'MISS' },
    { ...markdown, cache: 'HIT' },
    { ...home, cookie: 'theme=dark', cache: 'BYPASS', contains: 'class="dark"' },
    { ...home, cache: 'HIT' },
  ], 1, 4, { port: PROXY })
  await stage('proxy burst', [home], 8, 64, { port: PROXY, limit: 'nginx' })
  await sleep(1250)
  await stage('proxy recovery', [{ ...home, cache: 'HIT' }, ready], 1, 2, { port: PROXY })
}

if (import.meta.main) {
  // Independent of the per-request timeouts, cap the duration of the entire run.
  const deadline = setTimeout(() => {
    throw new Error('The local load test exceeded its time budget.')
  }, 180_000)
  try {
    await run()
  } finally {
    clearTimeout(deadline)
  }
}
