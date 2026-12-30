import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { validate, summarize } from './probe.mjs'

test('the launcher rejects target arguments before starting Docker', () => {
  const file = fileURLToPath(new URL('./run.sh', import.meta.url))
  const shell = spawnSync('sh', [file, 'https://example.invalid'], { env: {}, timeout: 15000, encoding: 'utf8' })
  assert.equal(shell.status, 2)
  assert.match(shell.stderr, /does not accept a target/)
})

test('the driver refuses to start outside its disposable service', () => {
  const file = fileURLToPath(new URL('./probe.mjs', import.meta.url))
  const driver = spawnSync(process.execPath, ['--input-type=module', '-'], {
    env: {}, input: readFileSync(file), timeout: 15000, encoding: 'utf8',
  })
  assert.equal(driver.status, 1)
  assert.match(driver.stderr, /isolated/)
})

test('limited searches must reject with a retry time, class and no-store', () => {
  const headers = { 'retry-after': '1', 'cache-control': 'no-store', 'x-catalog-admission': 'document;no-tokens' }
  const refusal = { status: 429, headers }
  validate({}, refusal, 'document')
  assert.throws(() => validate({}, refusal, 'interactive'))
  assert.throws(() => validate({}, refusal))
  for (const header of Object.keys(headers)) {
    assert.throws(() => validate({}, { ...refusal, headers: { ...headers, [header]: undefined } }, 'document'))
  }
  assert.throws(() => validate({}, { status: 503 }, 'nginx'))
})

test('a 200 must have the expected representation, content and cache behavior', () => {
  const route = { type: 'text/html', cards: 1, cache: 'BYPASS' }
  const headers = { 'content-type': 'text/html; charset=utf-8', 'x-origin-cache': 'BYPASS' }
  const response = { status: 200, headers, body: '<article data-artifact-id="x"></article>' }
  validate(route, response)
  assert.throws(() => validate({ ...route, type: 'text/markdown' }, response))
  assert.throws(() => validate({ ...route, cache: 'HIT' }, response))
  assert.throws(() => validate(route, { ...response, body: '<html>error</html>' }))
})

test('errors remain in the latency distribution and never count as success', () => {
  const rows = [
    { status: 200, ms: 10 },
    { status: 429, ms: 1 },
    { status: 200, ms: 2, error: 'representation' },
    { status: 503, ms: 5, error: 'overloaded' },
    { ms: 12000, error: 'timeout' },
  ]
  assert.deepEqual(summarize(rows, 12500), {
    requests: 5, ok: 1, limited: 1, serverErrors: 1, failures: 3,
    requestsPerSecond: 0.4, p50Ms: 5, p95Ms: 12000, p99Ms: 12000,
  })
})
