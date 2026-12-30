import {
  CLI_CLIENT_ID,
  HubClient,
  HubError,
  InstallRefused,
  PlanInstaller,
  PROFILE_MANAGED_ELSEWHERE,
  clearToken,
  isElectronManagedProfile,
  renderArtifactReviews,
  type InstallOutcome,
} from '@dsh-fish/hub/install'
import { commandFor, help, type Command } from './commands.js'
import { initSkill } from './init.js'
import { parseArgv, UsageError } from './parse-args.js'
import { resolveArtifact } from './resolve-source.js'
import { clean, plainLines, terminal } from './terminal.js'

export interface CliOutput {
  readonly stdout: (line: string) => void
  readonly stderr: (line: string) => void
  readonly color: boolean
  readonly columns?: number
}

function failure(error: unknown, command?: Command) {
  if (error instanceof UsageError) {
    return { code: 'USAGE', message: error.message, hint: `dsh-fish ${command ? command + ' ' : ''}--help` }
  }
  if (error instanceof HubError || error instanceof InstallRefused) {
    const { code, message } = error
    switch (code) {
      case 'BUILD_ALLOWANCE_REQUIRED':
        return {
          code,
          message: 'This install runs build scripts locally outside the agent sandbox.',
          hint: 'Review the source. Only use --allow-build-scripts with explicit permission.',
        }
      case 'NOT_FOUND':
        return { code, message, hint: 'Search with dsh-fish find <query>.' }
      case 'NOT_INSTALLED':
        return { code, message, hint: 'Check the selected profile with dsh-fish list.' }
      case 'UNAUTHENTICATED':
        return { code, message, hint: 'Sign in with dsh-fish login.' }
      default:
        return { code, message }
    }
  }
  if (error instanceof TypeError && error.message === 'fetch failed') {
    return { code: 'NETWORK', message: 'Connection failed.', hint: 'Check your network and --registry URL.' }
  }
  return { code: 'FAILED', message: error instanceof Error ? error.message : String(error) }
}

export async function runCli(argv: string[], io: CliOutput, signal: AbortSignal, version: string): Promise<number> {
  const json = argv.includes('--json')
  const ui = terminal(io.color && !json, io.columns)
  function print(value: unknown, text: string | (() => string)) {
    if (json) io.stdout(JSON.stringify(value, null, 2))
    else io.stdout(typeof text === 'string' ? text : text())
  }
  let command: Command | undefined
  try {
    const { command: input, positional, flags } = parseArgv(argv)
    if (flags.version) {
      print({ version }, version)
      return 0
    }
    const name = input === 'help' ? positional[0] : input
    if (name) command = commandFor(name)
    if (!command || flags.help || input === 'help') {
      const text = help(command)
      print({ help: text }, text)
      return 0
    }
    if (flags.dryRun && command !== 'add') throw new UsageError('Only add accepts --dry-run.')
    if (flags.limit !== undefined && command !== 'find') throw new UsageError('Only find accepts --limit.')

    const { profile } = flags
    const client = new HubClient(flags.registry, CLI_CLIENT_ID)
    const installer = new PlanInstaller(client, profile)
    const source = positional[0]
    const preview = command === 'show' || flags.dryRun
    if (!preview && ['add', 'remove', 'update'].includes(command) && isElectronManagedProfile(profile)) {
      throw new InstallRefused(
        'Harness Desktop owns the desktop profile. Manage it in the app or choose --profile web.',
        PROFILE_MANAGED_ELSEWHERE,
      )
    }

    switch (command) {
      case 'find': {
        const query = positional.join(' ')
        const result = await client.search({ query, kind: flags.kind, limit: flags.limit ?? 20 })
        print(result, () => ui.results(result))
        break
      }
      case 'show':
      case 'add': {
        if (!source || positional.length !== 1) throw new UsageError(`${command} needs one ID, URL or owner/repo.`)
        const artifact = await resolveArtifact(client, source)
        const plan = await client.installPlan({ artifactId: artifact.id, profile, record: !preview })
        if (preview) {
          print({ artifact, plan }, () => ui.preview(artifact, plan))
          break
        }
        const outcome = await installer.apply(plan, { allowBuildScripts: flags.allowBuildScripts, signal })
        print({ artifact, outcome }, () => ui.outcome('Installed', profile, outcome))
        break
      }
      case 'list': {
        const items = await installer.list()
        print({ profile, items }, () => ui.installed(profile, items))
        break
      }
      case 'remove': {
        if (!source || positional.length !== 1) throw new UsageError('remove needs one ID from dsh-fish list.')
        const result = await installer.remove(source, { signal })
        print(result, () => ui.outcome('Removed', profile, result))
        break
      }
      case 'update': {
        if (positional.length > 1 || source === '') throw new UsageError('Pass one ID or omit it to update all.')
        const installed = await installer.list()
        const targets = source ? installed.filter((item) => item.artifactId === source) : installed
        if (source && !targets.length) {
          throw new InstallRefused(`Nothing installed as ${source} in profile ${profile}.`, 'NOT_INSTALLED')
        }
        const outcomes: InstallOutcome[] = []
        for (const item of targets) {
          const plan = await client.installPlan({ artifactId: item.artifactId, profile, record: true })
          const outcome = await installer.apply(plan, { allowBuildScripts: flags.allowBuildScripts, signal, replaceExisting: true })
          if (json) outcomes.push(outcome)
          else io.stdout(ui.outcome('Updated', profile, outcome))
        }
        if (json) print({ profile, outcomes }, '')
        else if (!targets.length) io.stdout(ui.installed(profile, targets))
        break
      }
      case 'login': {
        const grant = await client.requestDeviceCode()
        const url = grant.verification_uri_complete ?? grant.verification_uri
        if (json) io.stderr(JSON.stringify({ url, userCode: grant.user_code }))
        else io.stdout(`Open ${clean(url)}\nEnter code  ${clean(grant.user_code)}`)
        await client.pollForToken(grant, signal)
        const me = await client.whoami()
        print(me, me.account ? `Signed in as ${clean(me.account.displayName)}.` : 'Signed in to dsh.fish.')
        break
      }
      case 'logout':
        await clearToken()
        print({ signedOut: true }, 'Signed out on this machine.')
        break
      case 'whoami': {
        const me = await client.whoami()
        print(me, me.account ? `Signed in as ${clean(me.account.displayName)}.` : 'Signed out. Run dsh-fish login.')
        break
      }
      case 'reviews':
      case 'rate': {
        if (!source) throw new UsageError(`${command} needs an ID, URL or owner/repo.`)
        const rating = Number(positional[1])
        if (command === 'rate' && (!Number.isInteger(rating) || rating < 1 || rating > 5)) {
          throw new UsageError('Choose a whole-number rating from 1 to 5.')
        }
        const { id } = await resolveArtifact(client, source)
        const comment = positional.slice(2).join(' ').trim()
        const reviews = command === 'reviews'
          ? await client.reviews({ artifactId: id })
          : await client.rate({ artifactId: id, rating, ...(comment && { comment }) })
        const title = command === 'rate' ? `Rated ${clean(id)}  ${rating} ★\n` : ''
        print(reviews, () => title + plainLines(renderArtifactReviews(reviews)))
        break
      }
      case 'init': {
        const result = await initSkill(process.cwd(), source)
        const path = clean(result.skillFile)
        print(result, result.created
          ? `Created ${path}\nAdd the dsh-plugin GitHub topic after you push.`
          : `Skill already exists at ${path}`)
        break
      }
    }
    return 0
  } catch (error) {
    const detail = failure(error, command)
    if (json) io.stderr(JSON.stringify({ error: detail }))
    else {
      const hint = detail.hint ? '\n' + detail.hint : ''
      io.stderr(`Error  ${plainLines(detail.message)}${hint}`)
    }
    return 1
  }
}
