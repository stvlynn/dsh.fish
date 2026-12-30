import { expect, test } from '@playwright/test'
import { awaitHydration } from '../lib/hydration'
import { E2E_ORIGIN } from '../lib/origin'

test.beforeEach(async ({ page }) => {
  await page.context().addCookies([{ name: 'community', value: 'discord.x.feedback', url: E2E_ORIGIN }])
  await page.setViewportSize({ width: 320, height: 560 })
})

test.describe('without scripts', () => {
  test.use({ javaScriptEnabled: false })

  test('the mobile install shortcut reaches both readable sets of commands', async ({ page }) => {
    await page.goto('/a/dsh-postgres-mcp', { waitUntil: 'domcontentloaded' })
    await page.locator('a[href="#hub_install"]').click()
    const panels = page.locator('#hub_install [role="tabpanel"]')
    await expect(panels).toHaveCount(2)
    for (const panel of await panels.all()) {
      const command = panel.locator('pre').first()
      await expect(command).toBeVisible()
      expect(await command.evaluate((node) => node.checkVisibility({ opacityProperty: true }))).toBe(true)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  })

  test('the mobile guide tree remains reachable', async ({ page }) => {
    await page.goto('/docs', { waitUntil: 'domcontentloaded' })
    await page.locator('label[for="docs-contents"]').click()
    await expect(page.locator('#docs-tree a[href="/docs/cli"]')).toBeVisible()
  })
})

test('resizing an open docs sheet releases its scroll lock', async ({ page }) => {
  await page.goto('/docs', { waitUntil: 'domcontentloaded' })
  await awaitHydration(page)
  const menu = page.locator('[aria-controls="docs-mobile-nav"]')
  await menu.click()
  await expect(page.locator('#docs-mobile-nav')).toBeVisible()
  await page.setViewportSize({ width: 1280, height: 640 })
  await expect(page.locator('#docs-mobile-nav')).toBeHidden()
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
  await expect(page.locator('#docs-tree')).toBeVisible()
})
