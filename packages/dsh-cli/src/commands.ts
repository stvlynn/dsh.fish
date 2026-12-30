import { KINDS, UsageError } from './parse-args.js'

/** Dispatch and both help screens use the same command names and aliases. */
const commands = {
  find: ['[query]', 'Search the catalog', 'postgres --kind bundle --limit 5', ['search', 'f', 's']],
  show: ['<source>', 'Preview files, warnings and install commands', 'release-notes', []],
  add: ['<source>', 'Install a plugin, skill, profile or preset', 'release-notes --dry-run', ['a', 'install', 'i']],
  list: ['', 'List installed artifacts in this profile', '-p web', ['ls']],
  update: ['[id]', 'Reinstall one artifact or all installed artifacts', 'release-notes', ['upgrade', 'check']],
  remove: ['<id>', 'Remove an installed artifact', 'release-notes', ['rm', 'r']],
  init: ['[name]', 'Create a SKILL.md', 'my-skill', []],
  reviews: ['<source>', 'Read ratings and recent comments', 'release-notes', ['review']],
  rate: ['<source> <1-5> [comment...]', 'Replace your rating after signing in', 'release-notes 5', []],
  login: ['', 'Sign in with a device code', '', []],
  whoami: ['', 'Show the signed-in account', '', ['status']],
  logout: ['', 'Forget the local sign-in token', '', []],
} as const

export type Command = keyof typeof commands

const names = Object.keys(commands) as Command[]

export function commandFor(name: string): Command {
  const command = names.find((key) => key === name || commands[key][3].some((alias) => alias === name))
  if (command === undefined) throw new UsageError(`Unknown command "${name}".`)
  return command
}

const profile = '  -p, --profile <name>   Harness profile ($DSH_PROFILE or web)'
const registry = '  --registry <origin>    Hub URL ($DSH_FISH_URL or https://dsh.fish)'
const build = '  --allow-build-scripts  Allow reviewed build scripts outside the agent sandbox'
const source = '  <source>               Catalog ID, dsh.fish URL or owner/repo'
const yes = '  -y, --yes              Skip prompts only. Build scripts still need permission.'
const json = '  --json                 Machine-readable output'

const options: Record<Command, string[]> = {
  find: [`  -k, --kind <type>      ${KINDS.join(', ')}`, '  --limit <count>        1 to 100 results (default 20)', registry],
  add: [source, '  --dry-run              Preview without recording an install or changing files', profile, build, yes, registry],
  show: [source, profile, registry],
  list: [profile],
  remove: [profile, yes],
  update: [profile, build, yes, registry],
  reviews: [source, registry],
  rate: [source, registry],
  login: [registry],
  whoami: [registry],
  init: [],
  logout: [],
}

export function help(command?: Command): string {
  if (command) {
    const [args, summary, example, aliases] = commands[command]
    return [
      `dsh-fish ${command} ${args}`.trim(),
      summary,
      ...(aliases.length ? [`Aliases  ${aliases.join(', ')}`] : []),
      '',
      ...options[command],
      json,
      '',
      `  dsh-fish ${command} ${example}`.trimEnd(),
    ].join('\n')
  }
  return [
    'dsh-fish <command> [options]',
    '',
    ...names.map((key) => `  ${key.padEnd(9)} ${commands[key][1]}`),
    '',
    '  dsh-fish find postgres --kind bundle',
    '  dsh-fish add release-notes --dry-run',
    '  dsh-fish list --json',
    '',
    profile, registry, json,
    '  -h, --help             Run dsh-fish <command> --help for examples',
    '  -v, --version          Show the CLI version',
  ].join('\n')
}
