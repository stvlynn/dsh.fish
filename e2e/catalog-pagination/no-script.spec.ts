import { expect, test, type Page } from '@playwright/test'
import { CATALOG_PAGE_SIZE } from '../lib/pagination-fillers'

test.use({ javaScriptEnabled: false })

async function expectReadableCards(page: Page) {
  const cards = page.locator('main article')
  await expect(cards.getByRole('heading', { name: 'Postgres MCP' })).toBeVisible()
  // Playwright's toBeVisible accepts opacity:0. Check each card and its ancestors.
  const hidden = await cards.evaluateAll((articles) =>
    articles
      .filter((card) => !card.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
      .map((card) => card.querySelector('h3')?.textContent),
  )
  expect(hidden).toEqual([])
}

test('home and browse show readable cards without hydration', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('DeepSeek Harness Plugin Hub')
  await expectReadableCards(page)

  const allPlugins = page.getByRole('main').getByRole('link', { name: /^All plugins/ })
  await expect(allPlugins).toHaveAttribute('href', '/browse')
  await expect(allPlugins.locator('data')).toHaveAttribute('value', /^[1-9]\d*$/)
  await allPlugins.click()
  await expect(page).toHaveURL(/\/browse$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Browse')
  await expect(page.getByRole('article')).toHaveCount(CATALOG_PAGE_SIZE)
  await expectReadableCards(page)
})

test('browse links combine and remove filters without JavaScript', async ({ page }) => {
  await page.goto('/browse')
  const filters = page.getByRole('complementary')
  const topic = filters.getByRole('link', { name: 'Code review', exact: true })
  const verified = filters.getByRole('link', { name: 'Verified only' })

  await verified.click()
  await expect(page).toHaveURL(/\/browse\?verified=true$/)
  await expect(page.getByRole('heading', { name: 'Postgres MCP' })).toHaveCount(0)
  await topic.click()
  await expect(page).toHaveURL(/\/browse\?topic=code-review&verified=true$/)
  await expect(topic).toHaveAttribute('data-selected', 'true')
  await verified.click()
  await expect(page).toHaveURL(/\/browse\?topic=code-review$/)
  await expect(topic).toHaveAttribute('href', '/browse')
})

test('missing pages and missing plugins serve a readable 404 and recovery links', async ({ page }) => {
  for (const path of ['/unknown/missing/page', '/a/nonexistent-artifact']) {
    const response = await page.goto(path, { waitUntil: 'domcontentloaded' })
    expect(response?.status()).toBe(404)
    await expect(page.locator('head title')).toHaveCount(1)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(page.locator('main [data-empty="flukes"] h1')).toHaveText('Page not found')
    await expect(page.getByRole('link', { name: 'OpenAPI' })).toHaveAttribute('href', '/openapi.json')
  }
})
