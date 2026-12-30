import { expect, test } from '@playwright/test'
import { awaitHydration } from '../lib/hydration'
import { E2E_ORIGIN } from '../lib/origin'

for (const colorScheme of ['light', 'dark'] as const) {
  test(`raised cards, fields and buttons respond in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    await page.context().addCookies([{ name: 'community', value: 'discord.x.feedback', url: E2E_ORIGIN }])
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await awaitHydration(page)
    await expect(page.locator('body')).toHaveAttribute('data-material', 'raised')
    await expect(page.locator('html')).toHaveCSS('color-scheme', colorScheme)
    const card = page.locator('main article').first()
    await expect(card).toHaveCSS('background-image', /radial-gradient.*linear-gradient/)
    await expect(card).toHaveCSS('box-shadow', /inset/)
    expect(await card.evaluate((element) => parseFloat(getComputedStyle(element).borderTopLeftRadius))).toBeGreaterThan(0)
    const search = page.locator('main form[role="search"]')
    await expect(search).toHaveCSS('box-shadow', /inset/)
    const button = search.locator('[type="submit"]')
    await expect(button).toHaveCSS('background-image', /linear-gradient/)
    await button.hover()
    await page.mouse.down()
    await expect(button).toHaveCSS('background-image', 'none')
    await page.mouse.move(0, 0)
    await page.mouse.up()
    await expect(button).toHaveCSS('background-image', /linear-gradient/)

    const link = card.getByRole('link')
    const id = await card.getAttribute('data-artifact-id')
    await expect(link).toHaveAccessibleName(await card.locator('h3').innerText())
    await expect(link).toHaveAttribute('href', '/a/' + id)
    // The padding is part of the hit area, even with reduced motion.
    await card.click({ position: { x: 15, y: 15 } })
    await expect(page).toHaveURL('/a/' + id)
  })
}
