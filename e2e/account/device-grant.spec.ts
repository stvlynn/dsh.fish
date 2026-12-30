import { expect, test } from '@playwright/test'
import { awaitHydration } from '../lib/hydration'
import { E2E_ORIGIN } from '../lib/origin'

test.beforeEach(async ({ page }) => {
  await page.context().addCookies([{ name: 'community', value: 'discord.x.feedback', url: E2E_ORIGIN }])
  await page.route('**/api/auth/get-session*', (route) =>
    route.fulfill({ json: { session: { id: 'session-a' }, user: { id: 'user-a', name: 'Fixture User' } } }),
  )
})

test('editing all eight digits invalidates consent and ignores a stale claim', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 540 })
  let release!: () => void
  const pending = new Promise<void>((resolve) => { release = resolve })
  const claims: string[] = []
  await page.route('**/api/auth/device**', async (route) => {
    const request = route.request()
    const code = new URL(request.url()).searchParams.get('user_code')!
    expect(request.method()).toBe('GET')
    claims.push(code)
    if (code === '22223333') await pending
    await route.fulfill({ json: { status: code === '22223333' ? 'denied' : 'pending' } })
  })

  await page.goto('/device?user_code=11112222', { waitUntil: 'domcontentloaded' })
  await awaitHydration(page)
  const input = page.getByLabel('Device code', { exact: true })
  const consent = page.getByRole('button', { name: 'Authorize', exact: true })
  await expect(consent).toBeVisible()
  await expect(input).toHaveValue('11112222')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  await input.fill('22223333')
  await expect.poll(() => claims).toContain('22223333')
  await expect(consent).toHaveCount(0)
  await input.fill('33334444')
  await expect(consent).toBeVisible()

  const stale = page.waitForResponse((res) => res.url().includes('user_code=22223333'))
  release()
  await stale
  await expect(input).toHaveValue('33334444')
  await expect(consent).toBeVisible()
  expect(claims).toEqual(['11112222', '22223333', '33334444'])
})

test('failed submission history is retryable and never appears empty', async ({ page }) => {
  let requests = 0
  await page.route('**/api/v1/submissions/mine', (route) => {
    requests++
    return requests === 1
      ? route.fulfill({ status: 503, json: { error: 'unavailable' } })
      : route.fulfill({ json: { items: [] } })
  })
  await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
  await awaitHydration(page)
  const empty = page.locator('main [data-empty="boat"]')
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(empty).toHaveCount(0)
  await expect(page.locator('main [data-empty="beacon"]')).toBeVisible()
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(empty).toBeVisible()
  expect(requests).toBe(2)
})
