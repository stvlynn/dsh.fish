// Compare the same UI fields in every language with a known Git revision.
// Run at repository root with Node 24. The base must contain all six catalogs.
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'

const base = process.argv[2] ?? 'e0bea5e2cb068e67dc32e95d386a3e19be892d8a'
const source = 'frontend/src/shared/config/i18n/messages'
const revision = execFileSync('git', ['rev-parse', '--verify', '--end-of-options', base + '^{commit}'], {
  encoding: 'utf8',
}).trim()

// Complete explanatory copy in the baseline UI. Keep the labels and headings
// themselves out of the prose budget. Include title attributes that explain
// a trust signal, toast messages, and every install or permission warning.
const explanations = [
  'community.discord.title',
  'community.x.title',
  'community.feedback.title',
  'artifactKind.bundle.description',
  'artifactKind.profile.description',
  'artifactKind.skill.description',
  'artifactKind.agentPreset.description',
  'home.heroSubtitle',
  'browse.facetLimit',
  'browse.emptyHint',
  'collection.category.description',
  'artifact.verifiedTitle',
  'artifact.badge.description',
  'artifact.reviews.readOnly',
  'install.viaPluginBody',
  'install.viaCliBody',
  'install.profileNote',
  'install.warning.buildAllowance',
  'install.warning.unpinnedGitSpec',
  'install.warning.profileOrder',
  'submit.body',
  'auth.signInSubtitle',
  'device.subtitle',
  'device.grantExplain',
  'blog.series.harness.description',
  'blog.series.deepseek.description',
  'blog.series.changelog.description',
  'blog.series.notes.description',
  'notFound.body',
  'collection.topic.description',
  'collection.topic.guidance',
]

// Count messages on empty, success and failure screens, even the short
// unchanged ones. The stopped state is new and adds to today's total.
const feedback = [
  'browse.empty',
  'artifact.noReadme',
  'artifact.reviews.empty',
  'submit.approved',
  'submit.pending',
  'submit.signInRequired',
  'device.approved',
  'device.denied',
  'device.invalid',
  'device.signInFirst',
  'dashboard.noSubmissions',
  'docs.search.empty',
  'blog.empty',
  'common.error',
  'ask.rateLimited',
  'ask.unavailable',
  'ask.error',
  'ask.stopped',
]

const prompts = Array.from({ length: 12 }, (_, index) => `ask.suggested.q${index + 1}`)
const prose = [...explanations, ...feedback, ...prompts]

function length(values) {
  return values.reduce((count, value) => count + Array.from(value).length, 0)
}

function compare(before, after) {
  return { before, after, percentRemoved: Number((100 * (1 - after / before)).toFixed(2)) }
}

function placeholders(value) {
  return (value.match(/\{\w+\}/g) ?? []).sort().join(' ')
}

// Retain retired fields in the baseline so their removal stays measurable.
const retired = new Set(['browse.emptyHint', 'submit.signInRequired', 'install.viaCliBody', 'artifact.badge.description'])

function measure(name) {
  const file = source + '/' + name
  const baseline = JSON.parse(execFileSync('git', ['show', revision + ':' + file], { encoding: 'utf8' }))
  const current = JSON.parse(readFileSync(file, 'utf8'))
  function group(keys) {
    const before = []
    const after = []
    for (const key of keys) {
      if (retired.has(key) && !(key in baseline) && !(key in current)) continue
      const added = key === 'ask.stopped' && !(key in baseline)
      if (!added) {
        if (!baseline[key]?.trim()) throw new Error(`Missing baseline text for ${file} / ${key}`)
        before.push(baseline[key])
      }
      if (retired.has(key) && !(key in current)) continue
      if (!current[key]?.trim()) throw new Error(`Missing UI text for ${file} / ${key}`)
      if (!added && placeholders(baseline[key]) !== placeholders(current[key])) {
        throw new Error(`Changed placeholders for ${file} / ${key}`)
      }
      after.push(current[key])
    }
    return compare(length(before), length(after))
  }
  return {
    locale: name.slice(0, -5),
    explanations: group(explanations),
    feedback: group(feedback),
    prompts: group(prompts),
    prose: group(prose),
    catalog: compare(length(Object.values(baseline)), length(Object.values(current))),
  }
}

const names = readdirSync(source).filter((name) => name.endsWith('.json')).sort()
const original = execFileSync('git', ['ls-tree', '--name-only', revision + ':' + source], { encoding: 'utf8' })
  .split('\n')
  .filter((name) => name.endsWith('.json'))
  .sort()
if (names.length === 0 || names.join() !== original.join()) {
  throw new Error('Compare the same set of language catalogs on both revisions')
}

const results = names.map(measure)
const totals = {}
for (const group of ['explanations', 'feedback', 'prompts', 'prose', 'catalog']) {
  const sum = (column) => results.reduce((count, row) => count + row[group][column], 0)
  totals[group] = compare(sum('before'), sum('after'))
}
console.log(JSON.stringify({ revision, fields: prose.length, totals, results }, null, 2))
if (results.some(({ prose }) => prose.after * 2 > prose.before)) process.exitCode = 1
