import { expect, test } from '@playwright/test'
import { awaitHydration } from '../lib/hydration'
import { E2E_ORIGIN } from '../lib/origin'

const SESSION_PATH = '/api/auth/get-session'

test('public navigation needs no session request until a tab resumes', async ({ page }) => {
  const requests: string[] = []
  await page.route('**/api/auth/get-session*', async (route) => {
    requests.push(route.request().url())
    await route.fulfill({ json: { session: {}, user: { name: 'Fixture User' } } })
  })
  const response = await page.goto('/browse')
  expect(await response?.text()).toContain('href="/sign-in"')
  await awaitHydration(page)
  await page.locator('header nav a[href="/docs"]').first().click()
  await expect(page).toHaveURL(/\/docs$/)
  expect(requests).toHaveLength(0)

  // A different tab may have signed this reader in while the page was hidden.
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible()
  expect(new URL(requests[0]!).pathname).toBe(SESSION_PATH)
})

test('a stale session hint is verified and never serialized as a credential', async ({ page }) => {
  const token = 'invalid-session-fixture'
  await page.context().addCookies([
    { name: 'better-auth.session_token', value: token, url: E2E_ORIGIN, httpOnly: true },
  ])
  await page.route('**/api/auth/get-session*', (route) =>
    route.fulfill({ contentType: 'application/json', body: 'null' }),
  )
  const checked = page.waitForRequest((request) => new URL(request.url()).pathname === SESSION_PATH)
  const response = await page.goto('/ja/browse')
  expect(await response?.text()).not.toContain(token)
  await awaitHydration(page)
  await checked
  await expect(page.locator('header a[href="/ja/sign-in"]')).toBeVisible()
})

test('a browser cache hit after sign-in rechecks the anonymous document', async ({ page }) => {
  // Playwright request interception disables Chromium's HTTP cache. Emulate
  // the resource timing of a cached HTML response while mocking the session.
  await page.addInitScript(() => {
    Object.defineProperties(PerformanceNavigationTiming.prototype, {
      transferSize: { get: () => 0 },
      encodedBodySize: { get: () => 1024 },
    })
  })
  await page.route('**/api/auth/get-session*', (route) =>
    route.fulfill({ json: { session: {}, user: { name: 'Fixture User' } } }),
  )
  const response = await page.goto('/browse')
  expect(await response?.text()).toContain('href="/sign-in"')
  await awaitHydration(page)
  await expect(page.getByRole('button', { name: 'Account', exact: true })).toBeVisible()
})

test('a short viewport keeps account actions reachable by keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 260 })
  await page.context().addCookies([
    { name: 'better-auth.session_token', value: 'fixture', url: E2E_ORIGIN, httpOnly: true },
    { name: 'community', value: 'discord.x.feedback', url: E2E_ORIGIN },
  ])
  await page.route('**/api/auth/get-session*', (route) =>
    route.fulfill({ json: { session: {}, user: { name: 'Reader'.repeat(16), email: 'a'.repeat(56) + '@example.org' } } }),
  )
  await page.goto('/browse')
  await awaitHydration(page)
  const trigger = page.getByRole('button', { name: 'Account', exact: true })
  await trigger.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Account' })
  await expect(dialog.getByRole('link', { name: 'Dashboard' })).toBeFocused()
  await page.keyboard.press('Tab')
  const signOut = dialog.getByRole('button', { name: 'Sign out' })
  await expect(signOut).toBeFocused()
  await expect(signOut).toBeInViewport()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})
