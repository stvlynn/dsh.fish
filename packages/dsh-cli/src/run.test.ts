import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HubClient } from '@dsh-fish/hub/install'
import { runCli } from './run.js'

const artifact = {
  id: 'notes',
  displayName: 'Release notes',
  summary: 'Write a changelog.',
  sourceUrl: 'https://github.com/acme/notes',
  verified: true,
  deprecated: true,
  kind: 'skill',
}
const plan = {
  artifactId: 'notes',
  kind: 'skill',
  profile: 'web',
  steps: [{ type: 'write-file', root: 'dsh-home', relativePath: 'skills/notes.md', downloadUrl: 'https://example.test/file' }],
  manualCommands: ['npx @dsh-fish/cli add notes --profile web'],
  warningKeys: [],
  scannedAtCommit: 'c086249',
}

async function cli(argv: string[], color = false) {
  const out: string[] = []
  const err: string[] = []
  const status = await runCli(argv, {
    stdout: (line) => out.push(line),
    stderr: (line) => err.push(line),
    color,
    columns: color ? 36 : undefined,
  }, new AbortController().signal, '1.2.3')
  return { out: out.join('\n'), err: err.join('\n'), status }
}

describe('CLI', () => {
  let home: string
  const request = vi.fn<typeof fetch>()
  beforeEach(async () => {
    home = await mkdtemp(join(tmpdir(), 'dsh-cli-'))
    vi.stubEnv('DSH_HOME', home)
    vi.stubEnv('DSH_FISH_URL', 'https://example.test')
    vi.stubEnv('DSH_PROFILE', 'web')
    vi.stubGlobal('fetch', request)
    request.mockReset().mockImplementation(async (input) => {
      switch (new URL(String(input)).pathname) {
        case '/api/v1/artifacts': return Response.json({ total: 45, items: [artifact] })
        case '/api/v1/artifacts/notes': return Response.json(artifact)
        case '/api/v1/artifacts/notes/install-plan': return Response.json(plan)
        case '/file': return new Response('# Release notes')
        default: throw new Error(`Unexpected request ${String(input)}`)
      }
    })
  })
  afterEach(async () => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    await rm(home, { force: true, recursive: true })
  })

  it('resolves aliases in contextual help without running the command', async () => {
    const help = await cli(['help', 'add'])
    expect(help.out).toContain('--dry-run')
    expect(help.out).toContain('--allow-build-scripts')
    expect(help.out).not.toContain('--limit')
    expect(await cli(['install', '-h'])).toEqual(help)
    expect(request).not.toHaveBeenCalled()
  })

  it('shows the returned count, trust flags and the next command in a narrow terminal', async () => {
    const { out, status } = await cli(['search', 'release', 'notes', '-k', 'skill', '--limit', '1'], true)
    expect(status).toBe(0)
    expect(String(request.mock.calls[0]?.[0])).toContain('?q=release+notes&kind=skill&limit=1')
    expect(out).toContain('1 of 45 results')
    expect(out).toContain('\x1b[1;94mnotes  Release notes\x1b[0m\n  skill · verified · deprecated')
    expect(out).toContain('dsh-fish show notes')
  })

  it('keeps terminal controls and duplicate summaries out of plain text and preserves JSON', async () => {
    const item = { ...artifact, displayName: '\x1b[31mNOTES\x1b[0m', summary: 'notes.' }
    const payload = { total: 1, items: [item] }
    request.mockImplementation(async () => Response.json(payload))
    const { out } = await cli(['find'])
    expect(out).not.toContain('\x1b')
    expect(out).not.toContain('notes.')
    const json = await cli(['find', '--json'], true)
    expect(JSON.parse(json.out)).toEqual(payload)
    expect(json.err).toBe('')
  })

  it.each([['--limit', '0'], ['--limit', '101'], ['--limit', '2.5'], ['--kind', 'unknown']])(
    'returns a structured usage error for find %s %s before making a request',
    async (flag, value) => {
      const result = await cli(['find', flag, value, '--json'])
      expect(result.status).toBe(1)
      expect(result.out).toBe('')
      expect(JSON.parse(result.err).error.code).toBe('USAGE')
      expect(request).not.toHaveBeenCalled()
    },
  )

  it('does not ignore --dry-run on unsupported mutations', async () => {
    const result = await cli(['remove', 'notes', '--dry-run'])
    expect(result.status).toBe(1)
    expect(result.err).toContain('dsh-fish remove --help')
    expect(request).not.toHaveBeenCalled()
  })

  it('previews the file destination and provenance without recording an install, downloading or writing', async () => {
    const preview = await cli(['add', 'notes', '--dry-run', '--yes'])
    expect(preview.out).toContain('$DSH_HOME/skills/notes.md')
    expect(preview.out).toContain(plan.scannedAtCommit)
    expect(preview.out).toContain(plan.manualCommands[0])
    expect(preview).toEqual(await cli(['show', 'notes']))
    const result = await cli(['i', 'notes', '--dry-run', '--json'])
    expect(JSON.parse(result.out)).toEqual({ artifact, plan })
    expect(request).toHaveBeenCalledTimes(6)
    for (const [url] of request.mock.calls.filter((_, i) => i % 2 === 1)) {
      expect(String(url)).toContain('profile=web&record=false')
    }
    expect(await readdir(home)).toEqual([])
  })

  it('preserves source warnings and refuses to grant build scripts through --yes', async () => {
    const bundle = {
      ...plan, kind: 'bundle',
      steps: [{ type: 'add-package', requiresBuildAllowance: true, spec: 'github:acme/notes' }],
      warningKeys: ['install.warning.unpinnedGitSpec'],
      manualCommands: [...plan.manualCommands, 'dsh plugin --profile web add github:acme/notes'],
    }
    request.mockImplementation(async (url) => Response.json(String(url).includes('install-plan') ? bundle : artifact))
    const preview = await cli(['show', 'notes'])
    expect(preview.out).toContain('unpinned')
    expect(preview.out).toContain('outside the agent sandbox')
    expect(preview.out).toContain(bundle.manualCommands[1])
    const result = await cli(['install', 'notes', '--yes', '--json'])
    expect(result.status).toBe(1)
    expect(JSON.parse(result.err).error).toMatchObject({ code: 'BUILD_ALLOWANCE_REQUIRED', hint: expect.stringContaining('--allow-build-scripts') })
    expect(await readdir(home)).toEqual([])
  })

  it('installs, updates and removes a fixture skill using the shared installer in one isolated home', async () => {
    const empty = await cli(['update', '--json'])
    expect(JSON.parse(empty.out)).toEqual({ profile: 'web', outcomes: [] })
    const added = await cli(['add', 'notes', '--json'])
    expect(JSON.parse(added.out)).toMatchObject({ artifact, outcome: { artifactId: 'notes', restartRequired: true } })
    expect(await readFile(join(home, 'skills/notes.md'), 'utf8')).toBe('# Release notes')
    expect((await cli(['ls'])).out).toContain('web · 1 installed')
    const updated = await cli(['update', '--json'])
    expect(JSON.parse(updated.out)).toMatchObject({ profile: 'web', outcomes: [{ artifactId: 'notes' }] })
    const removed = await cli(['rm', 'notes', '--json'])
    expect(JSON.parse(removed.out)).toMatchObject({ artifactId: 'notes', restartRequired: true })
    expect(await readdir(join(home, 'skills'))).toEqual([])
    expect(JSON.parse((await cli(['list', '--json'])).out)).toEqual({ profile: 'web', items: [] })
  })

  it('shows actionable guidance for a failed connection', async () => {
    request.mockRejectedValueOnce(new TypeError('fetch failed'))
    const failed = await cli(['find'])
    expect(failed.out).toBe('')
    expect(failed.err).toContain('--registry')
    expect(failed.err).not.toContain('node_modules')
    expect(failed.status).toBe(1)
  })

  it('keeps interactive login hints off JSON stdout and never prints the device or access token', async () => {
    const grant = { verification_uri: 'https://example.test/device', user_code: 'ABCD-1234', device_code: 'secret-device' }
    const me = { account: { displayName: 'Fixture' } }
    request.mockResolvedValueOnce(Response.json(grant)).mockResolvedValueOnce(Response.json(me))
    vi.spyOn(HubClient.prototype, 'pollForToken').mockResolvedValue({
      accessToken: 'secret-access', baseUrl: 'https://example.test', obtainedAt: 'now',
    })
    const result = await cli(['login', '--json'])
    expect(JSON.parse(result.out)).toEqual(me)
    expect(JSON.parse(result.err)).toEqual({ url: grant.verification_uri, userCode: grant.user_code })
    expect(result.out + result.err).not.toContain('secret-')
  })
})
