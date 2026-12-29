import { describe, expect, it } from 'vitest'

import {
  buildCacheKey,
  isCacheableRequest,
  isMachineReadablePath,
  isStorableResponse,
} from './edge-cache'

describe('isCacheableRequest', () => {
  it('allows anonymous GET and HEAD requests', () => {
    expect(isCacheableRequest(new Request('https://dsh.fish/browse'))).toBe(true)
    expect(isCacheableRequest(new Request('https://dsh.fish/browse', { method: 'HEAD' }))).toBe(true)
  })

  it.each(['__dsh_accept=markdown', '__storage_generation=1'])(
    'does not cache a caller-supplied variant key %s',
    (query) => {
      expect(isCacheableRequest(new Request(`https://dsh.fish/browse?${query}`))).toBe(false)
    },
  )

  it('rejects other methods', () => {
    expect(isCacheableRequest(new Request('https://dsh.fish/browse', { method: 'POST' }))).toBe(
      false,
    )
  })

  it('rejects requests with credentials', () => {
    expect(
      isCacheableRequest(
        new Request('https://dsh.fish/browse', { headers: { cookie: 'session=abc' } }),
      ),
    ).toBe(false)
    expect(
      isCacheableRequest(
        new Request('https://dsh.fish/browse', { headers: { authorization: 'Bearer t' } }),
      ),
    ).toBe(false)
  })
})

describe('buildCacheKey', () => {
  it('keeps the URL as-is for HTML requests', () => {
    const key = buildCacheKey(
      new Request('https://dsh.fish/browse?q=git', { headers: { accept: 'text/html' } }),
    )
    expect(key.url).toBe('https://dsh.fish/browse?q=git')
  })

  it('marks markdown negotiation in the query string', () => {
    const key = buildCacheKey(
      new Request('https://dsh.fish/browse', {
        headers: { accept: 'text/markdown, text/html;q=0.9' },
      }),
    )
    expect(new URL(key.url).searchParams.get('__dsh_accept')).toBe('markdown')
  })

  it.each([
    ['Text/Markdown', true],
    ['text/x-markdown', true],
    ['text/html, text/markdown;q=0.2', false],
    ['text/markdown;Q=0', false],
    ['text/markdown;q=2', false],
    ['text/markdown;q=0.6, text/x-markdown;q=0', true],
  ] as const)('uses the negotiated representation for %s', (accept, isMarkdown) => {
    const key = buildCacheKey(new Request('https://dsh.fish/browse', { headers: { accept } }))
    expect(new URL(key.url).searchParams.has('__dsh_accept')).toBe(isMarkdown)
  })

  it('always builds a GET key so HEAD lookups hit what a GET stored', () => {
    const key = buildCacheKey(new Request('https://dsh.fish/browse', { method: 'HEAD' }))
    expect(key.method).toBe('GET')
  })
})

describe('isMachineReadablePath', () => {
  it.each([
    '/sitemap.xml',
    '/sitemaps/plugins-1.xml',
    '/feed.xml',
    '/robots.txt',
    '/ads.txt',
    '/openapi.json',
    '/.well-known/api-catalog',
    '/llms.txt',
    '/docs/llms.txt',
    '/docs/llms-full.txt',
    '/blog/llms.txt',
    '/indexnow-abc123.txt',
    '/api/v1/catalog/snapshot',
  ])('matches %s', (pathname) => {
    expect(isMachineReadablePath(pathname)).toBe(true)
  })

  it.each(['/browse', '/api/v1/plugins', '/sitemaps', '/feed.xml/extra'])(
    'does not match %s',
    (pathname) => {
      expect(isMachineReadablePath(pathname)).toBe(false)
    },
  )
})

describe('isStorableResponse', () => {
  const response = (init: {
    status?: number
    contentType?: string
    setCookie?: boolean
  }): Response => {
    const headers = new Headers()
    if (init.contentType !== undefined) {
      headers.set('content-type', init.contentType)
    }
    if (init.setCookie === true) {
      headers.set('set-cookie', 'session=abc; HttpOnly')
    }
    return new Response('body', { status: init.status ?? 200, headers })
  }

  it('stores machine-readable routes with their own cache-control', () => {
    expect(isStorableResponse('/sitemap.xml', response({ contentType: 'application/xml' }))).toBe(
      true,
    )
    expect(
      isStorableResponse('/api/v1/catalog/snapshot', response({ contentType: 'application/json' })),
    ).toBe(true)
  })

  it('stores anonymous HTML and markdown outside the API', () => {
    expect(
      isStorableResponse('/browse', response({ contentType: 'text/html; charset=utf-8' })),
    ).toBe(true)
    expect(
      isStorableResponse('/browse', response({ contentType: 'text/markdown; charset=utf-8' })),
    ).toBe(true)
  })

  it('never stores redirects, errors, or Set-Cookie responses', () => {
    expect(isStorableResponse('/browse', response({ status: 301 }))).toBe(false)
    expect(isStorableResponse('/sitemap.xml', response({ status: 500 }))).toBe(false)
    expect(
      isStorableResponse('/browse', response({ contentType: 'text/html', setCookie: true })),
    ).toBe(false)
  })

  it('never stores the rest of the API', () => {
    expect(
      isStorableResponse('/api/v1/plugins', response({ contentType: 'application/json' })),
    ).toBe(false)
  })

  it('does not store non-document content outside the whitelist', () => {
    expect(isStorableResponse('/browse', response({ contentType: 'application/json' }))).toBe(
      false,
    )
  })

  it('passes a no-store document through isStorableResponse so the wrapper can defer to it', () => {
    const headers = new Headers({ 'content-type': 'text/html; charset=utf-8' })
    headers.set('cache-control', 'no-store')
    const noStore = new Response('body', { status: 200, headers })

    // `isStorableResponse` deliberately knows nothing about cache-control: the
    // wrapper checks for `no-store` before stamping the default HTML lifetime.
    expect(isStorableResponse('/browse', noStore)).toBe(true)
  })
})
