import { describe, expect, it, vi } from 'vitest'
import { DomainError } from '@dsh-fish/backend/domain/shared/error.js'
import type { Container } from '@dsh-fish/backend/infrastructure/container.js'
import type { ArtifactDetail, InstallPlanDto } from '@/entities/artifact/model/types'
import { mockArtifact } from '@/entities/artifact/model/artifact.fixture'
import { prefersMarkdown, wantsMarkdownNotFound, estimateTokens } from './negotiate'
import { artifactMarkdown, listingItemMarkdown } from './artifact'
import { maybeMarkdownResponse, supportsMarkdownNegotiation } from './handler'
import { notFoundMarkdown, shouldServeMarkdownNotFound } from './not-found'

const ORIGIN = 'https://dsh.fish'

const DETAIL: ArtifactDetail = {
  ...mockArtifact(),
  payload: { kind: 'bundle', patch: {} } as never,
  availableLocales: ['en'],
  readmeMarkdown: '# Hello\n\nUse it well.',
  publishedAt: '2026-01-01T00:00:00.000Z',
  ask: { available: true, repoName: 'acme/dsh-hello' },
}

const PLAN: InstallPlanDto = {
  artifactId: 'dsh-hello',
  kind: 'bundle',
  profile: 'web',
  steps: [],
  manualCommands: [
    'npx @dsh-fish/cli add dsh-hello --profile web',
    'dsh plugin --profile web add github:acme/dsh-hello',
  ],
  warningKeys: [],
}

describe('prefersMarkdown', () => {
  it('is false without an Accept header and for a browser Accept', () => {
    expect(prefersMarkdown(null)).toBe(false)
    expect(prefersMarkdown('text/html,application/xhtml+xml,image/avif,*/*;q=0.8')).toBe(false)
  })

  it('is true when text/markdown is acceptable', () => {
    expect(prefersMarkdown('text/markdown')).toBe(true)
    expect(prefersMarkdown('text/markdown, text/html;q=0.9')).toBe(true)
  })

  it('respects q-values', () => {
    expect(prefersMarkdown('text/markdown;q=0')).toBe(false)
    expect(prefersMarkdown('text/html;q=1, text/markdown;q=0.5')).toBe(false)
  })
})

describe('estimateTokens', () => {
  it('estimates four characters per token', () => {
    expect(estimateTokens('abcd')).toBe(1)
    expect(estimateTokens('abcde')).toBe(2)
  })
})

describe('artifactMarkdown', () => {
  it('uses the plan profile once, surfaces warnings, and quotes upstream YAML scalars', () => {
    const command = 'npx @dsh-fish/cli add dsh-hello --profile local-dsh'
    const body = artifactMarkdown(ORIGIN, 'en', {
      ...DETAIL,
      displayName: '@acme/name: # one\n---',
      deprecated: true,
    }, {
      ...PLAN,
      profile: 'local-dsh',
      manualCommands: [command],
      warningKeys: ['install.warning.buildAllowance'],
    })
    expect(body).toContain('title: "@acme/name: # one ---"')
    expect(body).toContain('Deprecated')
    expect(body).toContain('Only allow sources you trust.')
    expect(body.split('\n').filter((line) => line.startsWith('npx '))).toEqual([command])
  })

  it('emits frontmatter, metadata, the install command, the readme and JSON-LD', () => {
    const markdown = artifactMarkdown(ORIGIN, 'en', DETAIL, PLAN)

    expect(markdown).toContain('title: "@acme/dsh-hello"')
    expect(markdown).toContain(`image: ${ORIGIN}/a/dsh-hello/og.png`)
    expect(markdown).toContain('# @acme/dsh-hello')
    expect(markdown).toContain('https://github.com/acme/dsh-hello')
    expect(markdown).toContain('npx @dsh-fish/cli add dsh-hello')
    expect(markdown).toContain('dsh plugin --profile web add github:acme/dsh-hello')
    expect(markdown).toContain('# Hello')
    expect(markdown).toContain('```json')
    const software = JSON.parse(markdown.split('```json\n')[1]!.split('\n```')[0]!)
    expect(software).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      identifier: DETAIL.id,
      isBasedOn: { '@type': 'SoftwareSourceCode', codeRepository: DETAIL.sourceUrl },
      softwareHelp: { '@type': 'CreativeWork', text: PLAN.manualCommands[0] },
    })
    expect(software).not.toHaveProperty('offers')
    expect(software).not.toHaveProperty('aggregateRating')
  })
})

describe('listingItemMarkdown', () => {
  it('links the name to the localized Markdown alias', () => {
    expect(listingItemMarkdown(ORIGIN, 'en', mockArtifact())).toBe(
      '- [@acme/dsh-hello](https://dsh.fish/a/dsh-hello.md) — A bundle.',
    )
    expect(listingItemMarkdown(ORIGIN, 'ja', mockArtifact())).toContain(
      'https://dsh.fish/ja/a/dsh-hello',
    )
  })
})

describe('maybeMarkdownResponse', () => {
  function stubContainer(): Container {
    return {
      config: { baseUrl: ORIGIN },
      useCases: {
        getArtifactDetail: { preview: async () => ({ artifact: DETAIL, plan: PLAN }) },
        searchArtifacts: {
          execute: async () => ({
            items: [mockArtifact()],
            total: 1,
            limit: 24,
            offset: 0,
          }),
        },
      },
    } as unknown as Container
  }

  function request(path: string, accept?: string): Request {
    return new Request(`${ORIGIN}${path}`, {
      headers: accept === undefined ? {} : { accept },
    })
  }

  it('returns null for a browser request', async () => {
    const response = await maybeMarkdownResponse(
      request('/a/dsh-hello', 'text/html'),
      stubContainer(),
    )
    expect(response).toBeNull()
  })

  it('serves a plugin page as markdown with the negotiation headers', async () => {
    const response = await maybeMarkdownResponse(
      request('/a/dsh-hello', 'text/markdown'),
      stubContainer(),
    )

    expect(response).not.toBeNull()
    expect(response!.headers.get('content-type')).toBe('text/markdown; charset=utf-8')
    expect(response!.headers.get('vary')).toBe('accept')
    expect(Number(response!.headers.get('x-markdown-tokens'))).toBeGreaterThan(0)
    expect(await response!.text()).toContain('# @acme/dsh-hello')
  })

  it('serves localized and listing paths as markdown', async () => {
    const localized = await maybeMarkdownResponse(
      request('/zh-CN/a/dsh-hello', 'text/markdown'),
      stubContainer(),
    )
    expect(localized).not.toBeNull()

    const browse = await maybeMarkdownResponse(
      request('/browse?q=mcp', 'text/markdown'),
      stubContainer(),
    )
    expect(browse).not.toBeNull()
    expect(await browse!.text()).toContain('- [@acme/dsh-hello]')

    const kind = await maybeMarkdownResponse(
      request('/kind/bundle', 'text/markdown'),
      stubContainer(),
    )
    expect(kind).not.toBeNull()

    const docs = await maybeMarkdownResponse(request('/docs/cli', 'text/markdown'), stubContainer())
    expect(docs).not.toBeNull()
    expect(await docs!.text()).toContain('npx @dsh-fish/cli')

    const localizedDocs = await maybeMarkdownResponse(
      request('/zh-CN/docs/quickstart', 'text/markdown'),
      stubContainer(),
    )
    expect(localizedDocs).not.toBeNull()
    expect(await localizedDocs!.text()).toContain('启动 Web UI')

    const blog = await maybeMarkdownResponse(request('/blog', 'text/markdown'), stubContainer())
    expect(blog).not.toBeNull()
    expect(await blog!.text()).toContain('/blog/harness/v0-1-2-alpha-1')

    const post = await maybeMarkdownResponse(
      request('/blog/notes/everything-is-a-plugin', 'text/markdown'),
      stubContainer(),
    )
    expect(post).not.toBeNull()
    expect(await post!.text()).toContain('everything is a plugin')
  })

  it('serves v2 .md aliases without an Accept header', async () => {
    const docs = await maybeMarkdownResponse(request('/docs/cli.md'), stubContainer())
    expect(docs).not.toBeNull()
    expect(docs!.headers.get('content-type')).toBe('text/markdown; charset=utf-8')
    expect(await docs!.text()).toContain('npx @dsh-fish/cli')

    const home = await maybeMarkdownResponse(request('/index.md'), stubContainer())
    expect(home).not.toBeNull()

    const docsIndex = await maybeMarkdownResponse(request('/docs/index.md'), stubContainer())
    expect(docsIndex).not.toBeNull()

    const artifact = await maybeMarkdownResponse(request('/a/dsh-hello.md'), stubContainer())
    expect(artifact).not.toBeNull()
    expect(await artifact!.text()).toContain('# @acme/dsh-hello')

    const localized = await maybeMarkdownResponse(request('/ja/docs/cli.md'), stubContainer())
    expect(localized).not.toBeNull()
  })

  it('uses a single localized detail preview for a custom profile', async () => {
    const container = stubContainer()
    const preview = vi.spyOn(container.useCases.getArtifactDetail, 'preview')
    const response = await maybeMarkdownResponse(request('/ja/a/dsh-hello.md?profile=local-dsh'), container)
    expect(response?.status).toBe(200)
    expect(preview).toHaveBeenCalledExactlyOnceWith('dsh-hello', 'ja', 'local-dsh')
  })

  it('still requires Accept on the HTML URL', async () => {
    expect(await maybeMarkdownResponse(request('/docs/cli'), stubContainer())).toBeNull()
    expect(await maybeMarkdownResponse(request('/a/dsh-hello'), stubContainer())).toBeNull()
  })

  it('falls through for UI routes and returns a recovery map for missing artifacts', async () => {
    const container = stubContainer()
    expect(await maybeMarkdownResponse(request('/submit', 'text/markdown'), container)).toBeNull()
    expect(
      await maybeMarkdownResponse(request('/kind/nope', 'text/markdown'), container),
    ).toBeNull()

    const missing = {
      ...container,
      useCases: {
        ...container.useCases,
        getArtifactDetail: {
          preview: async () => Promise.reject(DomainError.notFound('not found')),
        },
      },
    } as unknown as Container
    const response = await maybeMarkdownResponse(request('/a/missing', 'text/markdown'), missing)
    expect(response?.status).toBe(404)
    expect(await response?.text()).toContain('/llms.txt')
  })

  it('propagates database faults instead of turning them into missing artifacts', async () => {
    const container = stubContainer()
    vi.spyOn(container.useCases.getArtifactDetail, 'preview').mockRejectedValue(new Error('database'))
    await expect(maybeMarkdownResponse(request('/a/dsh-hello.md'), container)).rejects.toThrow('database')
  })

  it('keeps a paginated filtered search in the same language in body and Link headers', async () => {
    const container = stubContainer()
    const search = vi.spyOn(container.useCases.searchArtifacts, 'execute').mockResolvedValue({
      items: [mockArtifact()], total: 49, limit: 24, offset: 24,
    })
    const filters = 'q=code&kind=bundle&topic=code-review&topic=memory&verified=true&sort=recent'
    const url = `/zh-CN/browse.md?${filters}`
    const response = await maybeMarkdownResponse(request(`${url}&offset=24&tracking=x`), container)
    expect(search).toHaveBeenCalledWith({
      text: 'code', kinds: ['bundle'], topics: ['code-review', 'memory'], categories: [],
      verifiedOnly: true, sort: 'recent', offset: 24, limit: 24, locale: 'zh-CN',
    })
    const body = await response!.text()
    expect(body).toContain(`(${ORIGIN}/zh-CN/a/dsh-hello.md)`)
    expect(body).toContain(`(${ORIGIN}${url}&offset=48)`)
    expect(body).not.toContain('tracking')
    expect(response!.headers.get('link')).toContain(`<${ORIGIN}${url}>; rel="prev"`)
    expect(response!.headers.get('link')).toContain(`<${ORIGIN}${url}&offset=48>; rel="next"`)
  })

  it.each(['/ja/for/memory.md', '/ja/for/memory'])('offers the curated collection at %s', async (path) => {
    const container = stubContainer()
    const search = vi.spyOn(container.useCases.searchArtifacts, 'execute')
    const response = await maybeMarkdownResponse(
      request(`${path}?topic=web-search&q=noise`, path.endsWith('.md') ? undefined : 'text/markdown'),
      container,
    )
    expect(search).toHaveBeenCalledWith({
      topics: ['memory'], sort: 'popular', locale: 'ja', limit: 24, offset: 0,
    })
    expect(response?.headers.get('link')).toBeNull()
    expect(await response!.text()).toContain('/ja/a/dsh-hello.md')
  })

  it.each([
    '/browse.md?topic=memory&topic=multi-agent&topic=code-review',
    '/browse.md?topic=unknown',
    '/browse.md?offset=-1',
    '/for/memory.md?offset=NaN',
  ])('refuses invalid listings before reading the catalog at %s', async (path) => {
    const container = stubContainer()
    const search = vi.spyOn(container.useCases.searchArtifacts, 'execute')
    const response = await maybeMarkdownResponse(request(path), container)
    expect(response?.status).toBe(404)
    expect(search).not.toHaveBeenCalled()
  })

  it('gives the homepage a title, catalog doors and a trending rail, without glossary copy', async () => {
    const response = await maybeMarkdownResponse(request('/', 'text/markdown'), stubContainer())
    expect(response).not.toBeNull()
    const body = await response!.text()
    expect(body).toMatch(/^# /m)
    expect(body).toMatch(/^## /m)
    expect(body).not.toMatch(/^### /m)
    expect(body).not.toContain('What dsh.fish is')
    expect(body).not.toContain('Plugin kinds')
    expect(body).not.toContain('For agents')
    expect(body).not.toContain('dsh.fish developer resources')
    expect(body).toContain('Trending')
  })
})

describe('supportsMarkdownNegotiation', () => {
  it('covers the home, listing and artifact paths, localized or not', () => {
    expect(supportsMarkdownNegotiation('/')).toBe(true)
    expect(supportsMarkdownNegotiation('/ja')).toBe(true)
    expect(supportsMarkdownNegotiation('/browse')).toBe(true)
    expect(supportsMarkdownNegotiation('/zh-CN/browse')).toBe(true)
    expect(supportsMarkdownNegotiation('/kind/bundle')).toBe(true)
    expect(supportsMarkdownNegotiation('/category/git')).toBe(true)
    expect(supportsMarkdownNegotiation('/ko/for/memory')).toBe(true)
    expect(supportsMarkdownNegotiation('/for/nope')).toBe(false)
    expect(supportsMarkdownNegotiation('/a/dsh-hello')).toBe(true)
  })

  it('rejects UI-only pages and unknown taxonomy values', () => {
    expect(supportsMarkdownNegotiation('/submit')).toBe(false)
    expect(supportsMarkdownNegotiation('/docs/search')).toBe(false)
    expect(supportsMarkdownNegotiation('/kind/nope')).toBe(false)
    expect(supportsMarkdownNegotiation('/category/nope')).toBe(false)
  })

  it('covers product docs and the blog, localized or not', () => {
    expect(supportsMarkdownNegotiation('/docs')).toBe(true)
    expect(supportsMarkdownNegotiation('/ja/docs')).toBe(true)
    expect(supportsMarkdownNegotiation('/docs/cli')).toBe(true)
    expect(supportsMarkdownNegotiation('/zh-CN/docs/publish/skill')).toBe(true)
    expect(supportsMarkdownNegotiation('/blog')).toBe(true)
    expect(supportsMarkdownNegotiation('/ja/blog')).toBe(true)
    expect(supportsMarkdownNegotiation('/blog/harness')).toBe(true)
    expect(supportsMarkdownNegotiation('/zh-CN/blog/notes/everything-is-a-plugin')).toBe(true)
  })
})

describe('wantsMarkdownNotFound', () => {
  it('is true for curl defaults and explicit markdown', () => {
    expect(wantsMarkdownNotFound(null)).toBe(true)
    expect(wantsMarkdownNotFound('*/*')).toBe(true)
    expect(wantsMarkdownNotFound('text/markdown')).toBe(true)
    expect(wantsMarkdownNotFound('text/x-markdown')).toBe(true)
  })

  it('is false for browsers and JSON clients', () => {
    expect(wantsMarkdownNotFound('text/html,application/xhtml+xml')).toBe(false)
    expect(wantsMarkdownNotFound('application/json')).toBe(false)
  })
})

describe('notFoundMarkdown', () => {
  it('points agents at the sitemap, llms.txt, docs and API', () => {
    const body = notFoundMarkdown('https://dsh.fish', 'en')
    expect(body).toContain('/sitemap.xml')
    expect(body).toContain('/llms.txt')
    expect(body).toContain('/docs/developers')
    expect(body).toContain('/blog')
    expect(body).toContain('/openapi.json')
    expect(body).toContain('/api/v1/artifacts')
  })
})

describe('shouldServeMarkdownNotFound', () => {
  it('rewrites .md aliases and curl Accept, not browser HTML', () => {
    expect(shouldServeMarkdownNotFound(new Request('https://dsh.fish/missing.md'))).toBe(true)
    expect(shouldServeMarkdownNotFound(new Request('https://dsh.fish/missing'))).toBe(true)
    expect(
      shouldServeMarkdownNotFound(
        new Request('https://dsh.fish/missing', { headers: { accept: 'text/html' } }),
      ),
    ).toBe(false)
  })
})
