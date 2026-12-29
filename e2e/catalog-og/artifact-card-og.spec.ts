import { previewTokens } from '../../frontend/src/app/styles/palette.ts'
import { mkdirSync, readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const catalogOg = `${process.cwd()}/e2e/catalog-og`
// Review artifacts, not assertions: `OG_SHOTS_DIR` points the hosted runner at
// its artifact mount, and everywhere else the captures land in the gitignored
// Playwright output tree.
const shots = process.env.OG_SHOTS_DIR ?? `${process.cwd()}/test-results/catalog-og`

async function openPreview(page: Page, theme: 'light' | 'dark') {
  const html = readFileSync(`${catalogOg}/og-card-preview.html`, 'utf8').replace(
    '/* {{TOKENS}} */',
    previewTokens(`${process.cwd()}/frontend`),
  )
  await page.route('**/og-card-preview.html', (route) =>
    route.fulfill({ contentType: 'text/html; charset=utf-8', body: html }),
  )
  await page.route('**/fixtures/custom-og.png', (route) =>
    route.fulfill({
      contentType: 'image/png',
      path: `${catalogOg}/fixtures/custom-og.png`,
    }),
  )
  await page.route('**/fixtures/generated-og.png', (route) =>
    route.fulfill({
      contentType: 'image/png',
      path: `${catalogOg}/fixtures/generated-og.png`,
    }),
  )
  await page.goto('/og-card-preview.html')
  if (theme === 'dark') {
    await page.evaluate(() => document.documentElement.classList.add('dark'))
  }
}

test.describe('catalog card Social preview', () => {
  test('keeps title contrast while the OG image stays a texture', async ({ page }) => {
    await openPreview(page, 'light')

    const title = page.locator('[data-card="generated"] .title')
    const img = page.locator('[data-card="generated"] .artifact-og img')

    await expect(title).toBeVisible()
    await expect(img).toBeVisible()

    const imgStyles = await img.evaluate((el) => {
      const style = getComputedStyle(el)
      return { opacity: Number(style.opacity), filter: style.filter }
    })
    expect(imgStyles.opacity).toBeGreaterThan(0.3)
    expect(imgStyles.opacity).toBeLessThan(0.55)
    expect(imgStyles.filter).toContain('blur')

    const titleColor = await title.evaluate((el) => getComputedStyle(el).color)
    // Chromium normalizes the HSL foreground to an sRGB triplet.
    const rgb = titleColor.match(/^rgb\((\d+), (\d+), (\d+)\)$/)
    expect(rgb).not.toBeNull()
    expect(Math.max(...rgb!.slice(1).map(Number))).toBeLessThan(64)
  })

  test('captures light and dark treatments', async ({ page }) => {
    mkdirSync(shots, { recursive: true })
    await openPreview(page, 'light')
    await page.screenshot({
      path: `${shots}/artifact-card-og-light.png`,
      fullPage: true,
    })
    await page.locator('[data-card="generated"]').screenshot({
      path: `${shots}/artifact-card-og-generated-light.png`,
    })
    await page.locator('[data-card="custom"]').screenshot({
      path: `${shots}/artifact-card-og-custom-light.png`,
    })

    await openPreview(page, 'dark')
    await page.screenshot({
      path: `${shots}/artifact-card-og-dark.png`,
      fullPage: true,
    })
    await page.locator('[data-card="generated"]').screenshot({
      path: `${shots}/artifact-card-og-generated-dark.png`,
    })
  })
})
