import { expect, test } from '@playwright/test'
import { awaitHydration, hitArea, markOf } from '../lib/icons.ts'

/**
 * The icon controls a thumb has to hit.
 *
 * One phone rather than the device matrix the readme suite needs: a hit area is
 * CSS pixels and does not change with the viewport, so the thing worth checking
 * here is that a coarse pointer gets the larger target and that the controls only
 * a phone shows — the menu toggle, the mobile navigation sheet — are marked and
 * reachable.
 */

test.describe('the mobile menu toggle', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/browse', { waitUntil: 'domcontentloaded' })
    await awaitHydration(page)
  })

  test('swaps its mark, and reports the state it swapped into', async ({ page }) => {
    const toggle = page.getByRole('button', { name: 'Menu' })
    await expect(toggle).toBeVisible()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    const closed = await markOf(toggle)

    await toggle.click()

    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    // The mark is the visible half of the state; `aria-expanded` is the half a
    // screen reader gets. Neither is left to carry it alone.
    await expect.poll(async () => markOf(toggle)).not.toEqual(closed)
  })

  test('gets 44px of thumb', async ({ page }) => {
    const area = await hitArea(page.getByRole('button', { name: 'Menu' }))
    expect(area.width).toBeGreaterThanOrEqual(44)
    expect(area.height).toBeGreaterThanOrEqual(44)
  })

  test('opens a sheet whose destinations are marked and tall enough to tap', async ({ page }) => {
    await page.getByRole('button', { name: 'Menu' }).click()

    const sheet = page.getByRole('navigation', { name: 'Menu', exact: true })
    await expect(sheet).toBeVisible()

    // Four destinations, then the source repository and the community.
    const links = sheet.getByRole('link')
    await expect(links).toHaveCount(6)
    const count = await links.count()
    for (let index = 0; index < count; index += 1) {
      const link = links.nth(index)
      await expect(link.locator('svg')).toHaveCount(1)
      const box = await link.boundingBox()
      expect(box, `sheet link ${index}`).not.toBeNull()
      expect(box!.height).toBeGreaterThanOrEqual(44)
    }
  })
})

test.describe('the rest of the touch surface', () => {
  test('the language and theme controls get 44px too', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await awaitHydration(page)

    for (const name of [/^Language$/, /^Switch to/]) {
      const area = await hitArea(page.getByRole('button', { name }))
      expect(area.width).toBeGreaterThanOrEqual(44)
      expect(area.height).toBeGreaterThanOrEqual(44)
    }
  })

  test('the empty-state actions are marked and tappable', async ({ page }) => {
    await page.goto('/browse?q=zzzznothinghere', { waitUntil: 'domcontentloaded' })

    const main = page.getByRole('main')
    const empty = main.locator('[data-empty="spyglass"]')
    await expect(empty.getByRole('status')).toHaveText('No matches.')

    const actions = main.getByRole('link', { name: /^(Clear filters|Submit)$/ })
    await expect(actions).toHaveCount(2)
    for (let index = 0; index < 2; index += 1) {
      await expect(actions.nth(index).locator('svg')).toHaveCount(1)
      const box = await actions.nth(index).boundingBox()
      expect(box, `action ${index}`).not.toBeNull()
      expect(box!.height).toBeGreaterThanOrEqual(44)
    }
  })

  test('the kind tile clears the heading and leaves its label readable at phone width', async ({ page }) => {
    await page.goto('/browse', { waitUntil: 'domcontentloaded' })

    const card = page.locator('article[data-artifact-id="dsh-postgres-mcp"]')
    const tile = card.getByTitle('Bundle', { exact: true })
    const title = card.getByRole('heading', { name: 'Postgres MCP', exact: true })
    const label = card.getByText('Bundle', { exact: true })
    await expect(tile.locator('svg')).toBeVisible()
    await expect(title).toBeVisible()
    await expect(label).toBeVisible()

    const [tileBox, titleBox, labelBox] = await Promise.all([
      tile.boundingBox(), title.boundingBox(), label.boundingBox(),
    ])
    expect(tileBox).not.toBeNull()
    expect(titleBox).not.toBeNull()
    expect(labelBox).not.toBeNull()
    // The icon is next to the heading. The type is named in the facts below.
    expect(tileBox!.x + tileBox!.width).toBeLessThan(titleBox!.x - 4)
    expect(tileBox!.y + tileBox!.height).toBeLessThan(labelBox!.y)
  })
})
