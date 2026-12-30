import { expect, test } from '@playwright/test'
import { awaitHydration } from '../lib/hydration'
import { E2E_ORIGIN } from '../lib/origin'

test.beforeEach(async ({ page }) => {
  await page.context().addCookies([{ name: 'community', value: 'discord.x.feedback', url: E2E_ORIGIN }])
  await page.setViewportSize({ width: 320, height: 480 })
})

test('keyboard search distinguishes failures and empty results and respects the service order', async ({ page }) => {
  await page.route('**/api/v1/artifacts?*', (route) => {
    const q = new URL(route.request().url()).searchParams.get('q')
    if (q === 'offline') return route.fulfill({ status: 503, json: {} })
    const items = q === 'sql'
      ? [
          { id: 'dsh-postgres-mcp', displayName: 'Postgres', kind: 'bundle' },
          { id: 'another', displayName: 'SQL tools', kind: 'bundle' },
        ]
      : []
    return route.fulfill({ json: { items } })
  })
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await awaitHydration(page)
  const trigger = page.getByRole('button', { name: 'Search plugins', exact: true })
  await trigger.click()
  const dialog = page.getByRole('dialog')
  const input = dialog.getByRole('combobox')
  await expect(input).toBeFocused()
  await input.fill('none')
  await expect(dialog.locator('[data-empty="spyglass"] img')).toBeVisible()
  await input.fill('offline')
  await expect(dialog.locator('[data-empty="beacon"] img')).toBeVisible()
  await input.press('Escape')
  await expect(trigger).toBeFocused()
  await page.keyboard.press('Control+k')
  await expect(input).toHaveValue('')
  await input.fill('sql')
  const options = dialog.getByRole('option')
  await expect(options).toHaveCount(3)
  await input.press('ArrowDown')
  await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true')
  await expect(options.nth(1)).toHaveText('Postgres')
  await input.press('Enter')
  await expect(page).toHaveURL(/\/a\/dsh-postgres-mcp$/)
  await expect(dialog).toHaveCount(0)
})

test('language navigation carries search and fragment and the light override survives a dark OS', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/browse?q=postgres#results', { waitUntil: 'domcontentloaded' })
  await awaitHydration(page)
  const body = page.locator('body')
  const background = () => body.evaluate((el) => getComputedStyle(el).backgroundColor)
  const dark = await background()
  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await expect.poll(background).not.toBe(dark)
  const light = await background()
  await page.getByRole('button', { name: 'Language' }).click()
  await page.locator('header [popover] a[hreflang="zh-Hans"]').click()
  await expect(page).toHaveURL(/\/zh-CN\/browse\?q=postgres#results$/)
  await awaitHydration(page)
  await expect(body).toHaveCSS('background-color', light)
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-Hans')
})
