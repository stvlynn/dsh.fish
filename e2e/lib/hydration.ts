import { expect, type Page } from '@playwright/test'

/** Wait for React effects, including pages with a server-rendered sign-in link. */
export async function awaitHydration(page: Page): Promise<void> {
  await expect(page.locator('html')).toHaveAttribute('data-hydrated', 'true', { timeout: 20_000 })
}
