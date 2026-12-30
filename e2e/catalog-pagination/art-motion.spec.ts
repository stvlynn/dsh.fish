import { expect, test } from '@playwright/test'
import { awaitHydration } from '../lib/hydration'
import { E2E_ORIGIN } from '../lib/origin'

test.beforeEach(async ({ page }) => {
  await page.context().addCookies([{ name: 'community', value: 'discord.x.feedback', url: E2E_ORIGIN }])
})

test('the two gulls share the responsive image and pause outside the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const downloads: string[] = []
  page.on('request', (request) => {
    if (request.resourceType() === 'image' && request.url().includes('breach-')) downloads.push(request.url())
  })
  await page.goto('/')
  await awaitHydration(page)
  const art = page.locator('[data-art="breach"]')
  const bird = () => art.evaluate((el) => getComputedStyle(el, '::before').animationPlayState)
  const layer = () => art.evaluate((el) =>
    getComputedStyle(el, '::before').backgroundImage.includes(el.querySelector('img')!.currentSrc),
  )
  await expect.poll(layer).toBe(true)
  await expect.poll(bird).toBe('running')
  await expect(art.locator('img')).toHaveCount(1)
  expect(downloads).toHaveLength(1)
  expect(downloads[0]).toContain('420')
  const pause = art.getByRole('button', { name: 'Pause illustration' })
  await pause.focus()
  await page.keyboard.press('Enter')
  await expect.poll(bird).toBe('paused')
  await expect(art.locator('.sea-light')).toHaveCSS('animation-play-state', 'paused')
  await art.getByRole('button', { name: 'Play illustration' }).click()
  await expect.poll(bird).toBe('running')
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await expect.poll(bird).toBe('paused')
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.setViewportSize({ width: 1366, height: 920 })
  await expect.poll(() => art.locator('img').evaluate((img: HTMLImageElement) => img.currentSrc)).toContain('750')
  await expect.poll(layer).toBe(true)
  await expect.poll(bird).toBe('running')
  expect(downloads).toHaveLength(2)
})

test('reduced motion leaves a whole static image and no animated controls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await awaitHydration(page)
  const art = page.locator('[data-art="breach"]')
  await expect(art.locator('img')).toBeVisible()
  await expect(art.locator('img')).toHaveCSS('clip-path', 'none')
  await expect(art.locator('button')).toBeHidden()
  expect(await art.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0)
  await page.goto('/browse?q=zzzznothinghere')
  const spyglass = page.locator('[data-art="spyglass"]')
  await expect(spyglass.locator('img')).toBeVisible()
  expect(await spyglass.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0)
})
