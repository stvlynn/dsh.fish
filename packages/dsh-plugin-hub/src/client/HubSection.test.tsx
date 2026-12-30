/**
 * @vitest-environment jsdom
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HubSection } from './HubSection.js'
import { type HubState } from './api.js'
import { dictionaries, type HubLocaleKey } from './locale.js'

/** Renders English copy, and fails loudly on a key with no translation. */
function translate(key: HubLocaleKey, vars?: Record<string, string | number>): string {
  const template = dictionaries.en[key]
  if (template === undefined) throw new Error(`missing key: ${key}`)
  return template.replace(/\{(\w+)\}/g, (_match, name: string) => String(vars?.[name] ?? ''))
}

interface Route {
  status?: number
  body: unknown
}

function stubFetch(routes: Record<string, Route | (() => Route)>): void {
  vi.stubGlobal('fetch', async (input: string, init?: RequestInit) => {
    const path = input.replace('/api/dsh-fish', '')
    const key = `${init?.method ?? 'GET'} ${path}`
    const match = routes[key] ?? routes[`${init?.method ?? 'GET'} ${path.split('?')[0]}`]
    if (match === undefined) throw new Error(`unstubbed request: ${key}`)
    const route = typeof match === 'function' ? match() : match
    const status = route.status ?? 200
    return {
      ok: status < 400,
      status,
      json: async () => route.body,
    } as Response
  })
}

const STATE = {
  profile: 'local-dsh',
  baseUrl: 'https://dsh.fish',
  account: { signedIn: false },
  installed: [],
}

const CARD = {
  id: 'release-notes',
  kind: 'bundle',
  displayName: 'Release notes',
  summary: 'Summarise a release.',
  verified: true,
  deprecated: false,
  installs: 12,
  sourceUrl: 'https://github.com/acme/release-notes',
}

describe('HubSection', () => {
  beforeEach(() => {
    vi.unstubAllGlobals()
    // jsdom has a dialog element but no native top layer.
    HTMLDialogElement.prototype.showModal = function () { this.open = true }
    HTMLDialogElement.prototype.close = function () { this.open = false }
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('names the profile it will write into, so a desktop install is not mistaken for web', async () => {
    stubFetch({ 'GET /state': { body: STATE }, 'GET /catalog': { body: { total: 0, items: [] } } })
    render(<HubSection t={translate} />)

    await waitFor(() => {
      expect(screen.getByText(/profile local-dsh/)).toBeDefined()
    })
    for (const label of ['Browse', 'Installed', 'Account']) {
      expect(screen.getByRole('tab', { name: label })).toBeDefined()
    }
  })

  it('installs silently directly on Install button click and switches button to Uninstall', async () => {
    let installedList: Array<{ artifactId: string; kind: string; installedAt: string; packages: string[]; files: string[] }> = []

    stubFetch({
      'GET /state': () => ({
        body: {
          ...STATE,
          installed: installedList,
        },
      }),
      'GET /catalog': { body: { total: 1, items: [CARD] } },
      'POST /install': () => {
        installedList = [{
          artifactId: 'release-notes',
          kind: 'bundle',
          installedAt: new Date().toISOString(),
          packages: ['@acme/release-notes'],
          files: [],
        }]
        return {
          body: {
            artifactId: 'release-notes',
            steps: [{ summary: 'installed', applied: true }],
            restartRequired: false,
          },
        }
      },
    })
    render(<HubSection t={translate} />)

    const installBtn = await screen.findByRole('button', { name: 'Install' })
    expect(installBtn).toBeDefined()

    fireEvent.click(installBtn)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Uninstall' })).toBeDefined()
    })
  })

  it('opens readme preview modal when clicking on a card and fetches detail', async () => {
    stubFetch({
      'GET /state': { body: STATE },
      'GET /catalog': { body: { total: 1, items: [CARD] } },
      'GET /detail': {
        body: {
          ...CARD,
          readmeMarkdown: '# Release Notes Plugin\n\nThis is the documentation for release notes plugin.',
          readmeLocale: 'en',
          readmeMachineTranslated: false,
        },
      },
    })
    render(<HubSection t={translate} />)

    const card = await screen.findByRole('button', { name: 'Release notes' })
    fireEvent.click(card)

    expect((await screen.findByRole('dialog')).getAttribute('aria-labelledby')).toBeTruthy()
    expect(await screen.findByText('Release Notes Plugin')).toBeDefined()
    expect(await screen.findByText(/This is the documentation/)).toBeDefined()

    const closeBtn = screen.getByRole('button', { name: 'Close' })
    fireEvent.click(closeBtn)

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
  })

  it('keeps newer search results when a superseded request finishes last', async () => {
    let resolveFirst!: (response: Response) => void
    const first = new Promise<Response>((resolve) => { resolveFirst = resolve })
    let oldSignal: AbortSignal | undefined
    vi.stubGlobal('fetch', (path: string, init?: RequestInit) => {
      if (path.endsWith('/state')) return Promise.resolve(Response.json(STATE))
      if (path.includes('q=recent')) return Promise.resolve(Response.json({ total: 1, items: [CARD] }))
      oldSignal = init?.signal ?? undefined
      return first
    })
    render(<HubSection t={translate} />)
    expect(screen.getByRole('status').textContent?.trim()).toBe('Searching…')
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'recent' } })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    await screen.findByRole('button', { name: 'Release notes' })
    expect(oldSignal?.aborted).toBe(true)
    await act(async () => resolveFirst(Response.json({ total: 0, items: [] })))
    expect(screen.queryByText('No artifact matches.')).toBeNull()
    expect(screen.getByRole('button', { name: 'Install' }).closest('[role=button], button:not(.dshFish__button)')).toBeNull()
  })

  it('retries a failed catalog read and clears an empty search', async () => {
    let failed = false
    stubFetch({
      'GET /state': { body: STATE },
      'GET /catalog': () => {
        if (failed) return { body: { total: 1, items: [CARD] } }
        failed = true
        return { status: 502, body: { error: 'Catalog unavailable' } }
      },
      'GET /catalog?q=missing&locale=en-US': { body: { total: 0, items: [] } },
    })
    render(<HubSection t={translate} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Retry' }))
    await screen.findByRole('button', { name: 'Release notes' })
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'missing' } })
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    await screen.findByText('No artifact matches.')
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    await screen.findByRole('button', { name: 'Release notes' })
    expect(document.activeElement).toBe(screen.getByRole('searchbox'))
  })

  it('asks before enabling a source build and synchronizes removals across tabs', async () => {
    const allowances: boolean[] = []
    let installed = false
    vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
      if (path.endsWith('/state')) {
        const item = { artifactId: CARD.id, kind: CARD.kind, installedAt: '2026-01-01' }
        return Response.json({ ...STATE, installed: installed ? [item] : [] })
      }
      if (path.includes('/catalog')) return Response.json({ total: 1, items: [CARD] })
      if (path.endsWith('/install')) {
        const body = JSON.parse(String(init?.body))
        allowances.push(body.allowBuildScripts)
        if (!body.allowBuildScripts) {
          return Response.json({ code: 'BUILD_ALLOWANCE_REQUIRED', error: 'needs approval' }, { status: 409 })
        }
        installed = true
      } else if (path.endsWith('/remove')) installed = false
      else throw new Error('Unexpected route ' + path)
      return Response.json({ artifactId: CARD.id, restartRequired: false, steps: [] })
    })
    render(<HubSection t={translate} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Install' }))
    const allow = await screen.findByRole('button', { name: 'Allow build scripts and install' })
    expect(allowances).toEqual([false])
    expect(screen.getByRole('alert').textContent).toContain('release-notes')
    fireEvent.click(allow)
    await screen.findByRole('button', { name: 'Uninstall' })
    expect(allowances).toEqual([false, true])
    fireEvent.click(screen.getByRole('tab', { name: 'Installed' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Uninstall' }))
    await screen.findByText('No installs in this profile yet.')
    fireEvent.click(screen.getByRole('tab', { name: 'Browse' }))
    await screen.findByRole('button', { name: 'Install' })
  })

  it('renders user avatar and tooltip when signed in', async () => {
    const signedInState = {
      ...STATE,
      account: {
        signedIn: true,
        displayName: 'Alice Cooper',
        avatarUrl: 'https://example.com/avatar.png',
      },
    }

    stubFetch({
      'GET /state': { body: signedInState },
      'GET /catalog': { body: { total: 0, items: [] } },
    })

    render(<HubSection t={translate} />)

    screen.getByRole('tab', { name: 'Account' }).click()

    expect(await screen.findByText('Alice Cooper')).toBeDefined()
    expect(screen.getByText('Connected dsh.fish account')).toBeDefined()
    const avatar = screen.getByLabelText("Alice Cooper's avatar")
    expect(avatar).toBeDefined()

    // Hover avatar to trigger tooltip
    fireEvent.mouseEnter(avatar.parentElement!)
    expect(await screen.findByRole('tooltip')).toBeDefined()
    expect(screen.getByText(/Signed in as Alice Cooper/)).toBeDefined()
  })

  it('offers the device verification URL as an external link, not an in-place navigation', async () => {
    stubFetch({
      'GET /state': { body: STATE },
      'GET /catalog': { body: { total: 0, items: [] } },
      'POST /account/login': {
        body: {
          userCode: 'WXYZ-1234',
          verificationUrl: 'https://dsh.fish/device?user_code=WXYZ-1234',
          expiresAt: new Date(Date.now() + 600_000).toISOString(),
        },
      },
    })
    render(<HubSection t={translate} />)

    screen.getByRole('tab', { name: 'Account' }).click()
    const signIn = await screen.findByRole('button', { name: 'Sign in' })
    signIn.click()

    const link = await screen.findByRole('link', { name: /Open the verification page/ })
    expect(link.getAttribute('href')).toBe('https://dsh.fish/device?user_code=WXYZ-1234')
    expect(link.getAttribute('target')).toBe('_blank')
    expect(await screen.findByText(/WXYZ-1234/)).toBeDefined()
  })

  it('checks for plugin updates and shows update banner when available', async () => {
    stubFetch({
      'GET /state': { body: { ...STATE, version: '0.4.0' } },
      'GET /catalog': { body: { total: 0, items: [] } },
      'GET /check-update': {
        body: {
          currentVersion: '0.4.0',
          latestVersion: '0.5.0',
          hasUpdate: true,
        },
      },
      'POST /self-update': {
        body: {
          applied: true,
          restartRequired: true,
        },
      },
    })
    render(<HubSection t={translate} />)

    expect(await screen.findByText('v0.4.0')).toBeDefined()
    const checkBtn = screen.getByRole('button', { name: 'Check for updates' })
    fireEvent.click(checkBtn)

    expect(await screen.findByText(/New version: v0.5.0/)).toBeDefined()
    const upgradeBtn = screen.getByRole('button', { name: 'Update now' })
    fireEvent.click(upgradeBtn)

    expect(await screen.findByText('Updated successfully. Restart DSH to apply.')).toBeDefined()
  })

  it('replaces waiting with the host error when the token poll fails', async () => {
    let account: HubState['account'] = { signedIn: false }
    stubFetch({
      'GET /state': () => ({
        body: { ...STATE, account },
      }),
      'GET /catalog': { body: { total: 0, items: [] } },
      'POST /account/login': {
        body: {
          userCode: '43085132',
          verificationUrl: 'https://dsh.fish/device?user_code=43085132',
          expiresAt: new Date(Date.now() + 600_000).toISOString(),
        },
      },
    })
    render(<HubSection t={translate} />)

    screen.getByRole('tab', { name: 'Account' }).click()
    ;(await screen.findByRole('button', { name: 'Sign in' })).click()
    expect(await screen.findByText(/Waiting for you to approve/)).toBeDefined()

    account = { signedIn: false, error: 'Device authorization failed.' }
    expect(
      await screen.findByText('Device authorization failed.', {}, { timeout: 4000 }),
    ).toBeDefined()
    expect(screen.queryByText(/Waiting for you to approve/)).toBeNull()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeDefined()
  })
})

describe('dictionaries', () => {
  it('translates every key in both languages', () => {
    expect(Object.keys(dictionaries.zh).sort()).toEqual(Object.keys(dictionaries.en).sort())
  })
})
