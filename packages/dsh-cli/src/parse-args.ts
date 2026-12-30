export const DEFAULT_REGISTRY = 'https://dsh.fish'
export const DEFAULT_PROFILE = 'web'

export interface CliFlags {
  readonly registry: string
  readonly profile: string
  readonly json: boolean
  readonly yes: boolean
  readonly allowBuildScripts: boolean
  readonly kind?: string
  readonly limit?: number
  readonly dryRun: boolean
  readonly help: boolean
  readonly version: boolean
}

export interface CliRequest {
  readonly command: string
  readonly positional: string[]
  readonly flags: CliFlags
}

export const KINDS = ['bundle', 'profile', 'skill', 'agent-preset']

/**
 * Parse `dsh-fish <command> [args…]` the way the skills CLI does: a small
 * flag set, no framework, so `--help` on a subcommand never runs the command.
 */
export function parseArgv(argv: string[]): CliRequest {
  const positional: string[] = []
  let registry = process.env['DSH_FISH_URL']?.replace(/\/+$/, '') || DEFAULT_REGISTRY
  let profile = process.env['DSH_PROFILE']?.trim() || DEFAULT_PROFILE
  let json = false
  let yes = false
  let allowBuildScripts = false
  let kind: string | undefined
  let limit: number | undefined
  let dryRun = false
  let help = false
  let version = false

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index]!
    if (token === '--help' || token === '-h') {
      help = true
      continue
    }
    if (token === '--version' || token === '-v') {
      version = true
      continue
    }
    if (token === '--json') {
      json = true
      continue
    }
    if (token === '--yes' || token === '-y') {
      yes = true
      continue
    }
    if (token === '--dry-run') {
      dryRun = true
      continue
    }
    if (token === '--limit') {
      const raw = requireValue(argv, index, token)
      limit = Number(raw)
      if (!/^\d+$/.test(raw) || limit < 1 || limit > 100) {
        throw new UsageError('--limit needs a whole number from 1 to 100.')
      }
      index += 1
      continue
    }
    if (token === '--allow-build-scripts') {
      allowBuildScripts = true
      continue
    }
    if (token === '--registry') {
      registry = requireValue(argv, index, '--registry').replace(/\/+$/, '')
      index += 1
      continue
    }
    if (token === '--profile' || token === '-p') {
      profile = requireValue(argv, index, token).trim()
      index += 1
      continue
    }
    if (token === '--kind' || token === '-k') {
      kind = requireValue(argv, index, token)
      if (!KINDS.includes(kind)) {
        throw new UsageError(`Unknown kind "${kind}". Choose ${KINDS.join(', ')}.`)
      }
      index += 1
      continue
    }
    if (token.startsWith('-')) {
      throw new UsageError(`Unknown option ${token}.`)
    }
    positional.push(token)
  }

  const command = positional[0] ?? ''
  return {
    command,
    positional: positional.slice(1),
    flags: {
      registry,
      profile,
      json,
      yes,
      allowBuildScripts,
      dryRun,
      limit,
      ...(kind === undefined ? {} : { kind }),
      help,
      version,
    },
  }
}

export class UsageError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UsageError'
  }
}

function requireValue(argv: string[], index: number, flag: string): string {
  const value = argv[index + 1]
  if (value === undefined || value.trim() === '' || value.startsWith('-')) {
    throw new UsageError(`${flag} needs a value.`)
  }
  return value
}
