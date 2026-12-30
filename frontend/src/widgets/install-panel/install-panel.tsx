import { useState, type KeyboardEvent } from 'react'
import { CopySnippet } from '@/shared/ui/copy-snippet'
import type { ArtifactDetail, InstallPlanDto } from '@/entities/artifact/model/types'
import { useT } from '@/shared/config/i18n'
import { HUB_PLUGIN_SPEC } from '@/shared/config/site'
import { cn } from '@/shared/lib/utils'
import { AgentIcon, CliIcon, WarningIcon } from '@/shared/ui/icon'

// README heading slugs strip underscores. This namespace keeps their own
// #install anchors independent of the registry's install controls.
const METHODS = [
  { id: 'cli', label: 'install.viaCli', icon: CliIcon },
  { id: 'plugin', label: 'install.viaPlugin', icon: AgentIcon },
] as const

/**
 * The install surface — the reason the site exists.
 *
 * Both tabs render the *same* server-resolved plan. The CLI tab shows the plan's
 * `manualCommands` — the first of which is a real `npx @dsh-fish/cli add`
 * invocation; the plugin tab shows the one sentence an agent needs. They
 * cannot drift, because neither is written here: the domain's `buildInstallPlan`
 * produced both.
 */
export function InstallPanel({
  artifact,
  plan,
}: {
  artifact: ArtifactDetail
  plan: InstallPlanDto
}) {
  const t = useT()
  const [method, setMethod] = useState<typeof METHODS[number]['id']>('cli')

  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    const { key } = event
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) return
    event.preventDefault()
    const adjacent = method === 'cli' ? 'plugin' : 'cli'
    const next = key === 'Home' ? 'cli' : key === 'End' ? 'plugin' : adjacent
    setMethod(next)
    document.getElementById(`hub_install-tab-${next}`)?.focus()
  }

  return (
    <section id="hub_install" tabIndex={-1} className="@container/install material-panel rounded-continuous-xl min-w-0 scroll-mt-3 p-3 [overflow-wrap:anywhere] sm:p-4 [@media(scripting:none)]:scroll-mt-20">
      <h2 id="hub_install-title" className="material-text text-base font-semibold tracking-tight">{t('install.title')}</h2>

      {/* Keep the first command visible from the initial HTML. Without scripting
          both labelled methods are available in reading order. */}
      <div role="tablist" aria-labelledby="hub_install-title" className="material-well mt-2.5 grid grid-cols-1 gap-0.5 rounded-xl p-1 @[15rem]/install:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] [@media(scripting:none)]:hidden">
        {METHODS.map(({ id, label, icon: Icon }) => {
          const active = id === method
          return (
            <button
              key={id}
              id={`hub_install-tab-${id}`}
              type="button"
              role="tab"
              aria-controls={`hub_install-${id}`}
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onClick={() => setMethod(id)}
              onKeyDown={navigate}
              className={cn(
                'inline-flex min-h-10 min-w-0 items-center justify-center gap-1.5 rounded-lg px-1.5 py-1 text-[13px] font-medium',
                active ? 'material-thumb text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon className="size-4 shrink-0" weight={active ? 'fill' : 'bold'} />
              {t(label)}
            </button>
          )
        })}
      </div>

      <div
        role="tabpanel"
        id="hub_install-cli"
        aria-labelledby="hub_install-tab-cli"
        tabIndex={0}
        className={cn('mt-3', method !== 'cli' && 'hidden')}
      >
        <h3 className="mb-1 hidden font-medium [@media(scripting:none)]:block">{t('install.viaCli')}</h3>
        <div className="space-y-2">
          {plan.manualCommands.map((command, index) => (
            // Shell comments describe manual steps, so they have no copy button.
            <CopySnippet
              key={`${command}-${index}`}
              text={command}
              copyable={!command.trimStart().startsWith('#')}
            />
          ))}
        </div>
        <dl className="mt-2 flex flex-wrap gap-1.5 text-xs text-muted-foreground">
          <dt>{t('install.profileLabel')}</dt>
          <dd className="font-mono">{plan.profile}</dd>
        </dl>
      </div>

      <div
        role="tabpanel"
        id="hub_install-plugin"
        aria-labelledby="hub_install-tab-plugin"
        tabIndex={0}
        className={cn('mt-3 [@media(scripting:none)]:block', method !== 'plugin' && 'hidden')}
      >
        <h3 className="mb-1 hidden font-medium [@media(scripting:none)]:block">{t('install.viaPlugin')}</h3>
        <p className="text-sm text-muted-foreground">
          {t('install.viaPluginBody')}
        </p>
        <div className="mt-3 space-y-2">
          <CopySnippet text={`dsh plugin --profile ${plan.profile} add ${HUB_PLUGIN_SPEC}`} />
          <CopySnippet text={`install ${artifact.id} from the hub`} className="text-muted-foreground" />
        </div>
        {plan.profile !== 'local-dsh' && (
          <p className="mt-3 text-xs text-muted-foreground">
            {t('install.profileNote', { profile: plan.profile })}
          </p>
        )}
      </div>

      {plan.warningKeys.length > 0 ? (
        <ul className="material-groove-t mt-3 space-y-2 pt-3">
          {plan.warningKeys.map((key) => (
            <li
              key={key}
              className="flex gap-2 text-[13px] leading-5"
            >
              <WarningIcon className="mt-0.5 size-4 shrink-0 text-destructive" weight="bold" />
              <span>{t(key)}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
