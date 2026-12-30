import { stripVTControlCharacters } from 'node:util'
import type {
  ArtifactSummary,
  HubClient,
  InstallOutcome,
  InstallPlan,
  LockedArtifact,
  RemoveOutcome,
} from '@dsh-fish/hub/install'

/** Catalog metadata can contain control sequences. Keep them out of the terminal. */
function line(value: string): string {
  return stripVTControlCharacters(value).replace(/[\p{Cc}\p{Bidi_Control}\p{Zl}\p{Zp}]/gu, ' ')
}

export function clean(value: string): string {
  return line(value).trim()
}

export function plainLines(value: string): string {
  return value.split('\n').map(line).join('\n')
}

const warnings = new Map([
  ['install.warning.buildAllowance', 'Build scripts run on this machine outside the agent sandbox. Review the source before using --allow-build-scripts.'],
  ['install.warning.unpinnedGitSpec', 'The Git revision is unpinned. Future installs can fetch different code.'],
  ['install.warning.profileOrder', 'Bundles install in the order listed.'],
])

function identity(artifact: ArtifactSummary): string {
  const name = clean(artifact.displayName)
  const id = clean(artifact.id)
  const slug = name.toLowerCase().replace(/\s+/g, '-')
  return slug && slug !== id ? `${id}  ${name}` : id
}

function summary(artifact: ArtifactSummary): string {
  const text = clean(artifact.summary)
  const key = text.toLowerCase().replace(/[.。]+$/, '')
  return [artifact.displayName, artifact.id, artifact.kind].some((value) => clean(value).toLowerCase() === key)
    ? ''
    : text
}

function badges(artifact: ArtifactSummary): string {
  return [clean(artifact.kind), artifact.verified && 'verified', artifact.deprecated && 'deprecated'].filter(Boolean).join(' · ')
}

export function terminal(color: boolean, columns?: number) {
  const accent = (text: string) => color ? `\x1b[1;94m${text}\x1b[0m` : text
  const warning = (text: string) => color ? `\x1b[1;91m${text}\x1b[0m` : text

  function results(result: Awaited<ReturnType<HubClient['search']>>): string {
    const { items, total } = result
    if (!items.length) return 'No matches. Try a shorter query or remove --kind.'
    const count = items.length < total ? `${items.length} of ${total}` : String(total)
    const lines = [`${count} ${total === 1 ? 'result' : 'results'}`]
    for (const item of items) {
      const name = identity(item)
      const meta = badges(item)
      const narrow = columns && name.length + meta.length + 5 > columns
      lines.push('', accent(name) + (narrow ? '\n  ' : '  ·  ') + meta)
      const description = summary(item)
      if (description) lines.push(`  ${description}`)
    }
    const first = items[0]!.id
    if (/^[a-z0-9][a-z0-9-]*$/.test(first)) lines.push('', `Preview  dsh-fish show ${first}`)
    return lines.join('\n')
  }

  function preview(artifact: ArtifactSummary, plan: InstallPlan): string {
    const lines = [accent(identity(artifact)), badges(artifact)]
    const description = summary(artifact)
    if (description) lines.push(description)
    lines.push('', `Source   ${clean(artifact.sourceUrl)}`)
    if (plan.scannedAtCommit) lines.push(`Indexed  ${clean(plan.scannedAtCommit)}`)
    lines.push('', accent(`Preview · ${clean(plan.profile)}`))
    const keys = new Set(plan.warningKeys)
    // Profile plans can include a source build on an individual bundle.
    if (plan.steps.some((step) => step.type === 'add-package' && step['requiresBuildAllowance'])) {
      keys.add('install.warning.buildAllowance')
    }
    for (const key of keys) lines.push(warning('!') + ' ' + (warnings.get(key) ?? clean(key)))
    for (const step of plan.steps) {
      if (step.type === 'write-file') {
        const root = step['root'] === 'profile' ? `$DSH_HOME/profiles/${clean(plan.profile)}` : '$DSH_HOME'
        lines.push(`  Write  ${root}/${clean(String(step['relativePath']))}`)
      }
    }
    const [cli, ...native] = plan.manualCommands.filter((command) => !command.trimStart().startsWith('#'))
    if (cli) lines.push('', accent('Install'), '  ' + clean(cli))
    if (native.length) lines.push('', 'Or use Harness directly', ...native.map((command) => '  ' + clean(command)))
    return lines.join('\n')
  }

  function installed(profile: string, items: readonly LockedArtifact[]): string {
    if (items.length === 0) return `No installs in ${clean(profile)}. Try dsh-fish find.`
    return [
      accent(`${clean(profile)} · ${items.length} installed`),
      ...items.map((item) => `  ${clean(item.artifactId)}  ·  ${clean(item.kind)}  ·  ${clean(item.installedAt)}`),
    ].join('\n')
  }

  function outcome(action: 'Installed' | 'Updated' | 'Removed', profile: string, result: InstallOutcome | RemoveOutcome): string {
    const lines = [
      accent(`${action} ${clean(result.artifactId)} · ${clean(profile)}`),
      ...result.steps.map((step) => `  ${step.applied ? '✓' : '·'} ${clean(step.summary)}`),
    ]
    if ('credentialsNeeded' in result && result.credentialsNeeded.length) {
      lines.push(`Set before use  ${result.credentialsNeeded.map(clean).join(', ')}`)
    }
    if (result.restartRequired) lines.push('Restart Harness to apply changes.')
    return lines.join('\n')
  }

  return { results, preview, installed, outcome }
}
