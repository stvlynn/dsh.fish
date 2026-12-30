import { EmptyState } from '@/shared/ui/empty-state'
import { memo, useMemo, useSyncExternalStore } from 'react'
import { AgentActivity } from '@/shared/ui/agents/agent-activity'
import type { AgentActivityItem } from '@/shared/ui/agents/agent-activity/types'
import { Citations, type CitationItem } from '@/shared/ui/agents/citations'
import { Message, MessageContent, MessageGroup } from '@/shared/ui/agents/message'
import { MessageScroller } from '@/shared/ui/agents/message-scroller'
import { PromptInput } from '@/shared/ui/agents/prompt-input'
import { StreamingResponse } from '@/shared/ui/agents/streaming-response'
import { AgentProgress, ReasoningText } from '@/shared/ui/agents/loading-states'
import { Loader } from '@/shared/ui/motion/loader'
import { Markdown } from '@/shared/ui/markdown'
import { useT } from '@/shared/config/i18n'
import { useDisplayClock } from '@/shared/lib/hooks/use-display-clock'
import { deepWikiSearchUrl, githubBlobUrl, type AskTurn } from '../model/ask-session'
import type { AskThread } from '../model/ask-thread'

export function AskArtifactPanel({ thread, className }: { thread: AskThread; className?: string }) {
  const t = useT()
  const { session, draft } = useSyncExternalStore(thread.subscribe, thread.getSnapshot, thread.getSnapshot)
  const busy = session.turns.at(-1)?.status === 'streaming'

  return (
    <div className={className}>
      <MessageScroller className="min-h-0 flex-1 px-1" busy={busy} label={t('ask.title')}>
        <MessageGroup spacing="compact">
          {!session.turns.length && (
            <EmptyState scene="message" size="panel">{null}</EmptyState>
          )}
          {session.turns.map((turn) => (
            <AskTurnView key={turn.id} turn={turn} />
          ))}
        </MessageGroup>
      </MessageScroller>
      <PromptInput
        value={draft}
        onValueChange={thread.setDraft}
        onSubmit={thread.send}
        loading={busy}
        onStop={thread.stop}
        submitLabel={t('ask.send')}
        stopLabel={t('ask.stop')}
        placeholder={t('ask.placeholder')}
        aria-label={t('ask.placeholder')}
        minRows={2}
        maxRows={6}
        className="mt-2 shrink-0"
      />
    </div>
  )
}

// The reducer retains completed turn references. A new token must not
// reparse every preceding answer's Markdown or restart its display clock.
const AskTurnView = memo(function AskTurnView({ turn }: { turn: AskTurn }) {
  const t = useT()
  const displayed = useDisplayClock(turn.answer, {
    flush: turn.status !== 'streaming',
    resetKey: turn.id,
  })
  const activity = useMemo<AgentActivityItem[]>(() =>
    turn.files.map((file, index) => ({
      id: `${turn.id}-file-${index}`,
      type: 'tool',
      action: 'read',
      target: t('ask.scanning', { path: file.path }),
    })),
  [t, turn.files, turn.id])
  const citations = useMemo<CitationItem[]>(() => {
    if (turn.status === 'streaming') return []
    const items = turn.cites.map((cite, index) => ({
      id: `${turn.id}-cite-${index}`,
      title: cite.path,
      domain: cite.repo,
      url: githubBlobUrl(cite),
    }))
    if (turn.queryId) {
      items.unshift({
        id: `${turn.id}-deepwiki`,
        title: t('ask.deepwiki'),
        domain: 'deepwiki.com',
        url: deepWikiSearchUrl(turn.queryId),
      })
    }
    return items
  }, [t, turn.cites, turn.id, turn.queryId, turn.status])

  return (
    <>
      <Message from="user" animateIn>
        <MessageContent>
          <p className="material-well rounded-continuous-lg px-3 py-2 text-sm text-foreground [overflow-wrap:anywhere]">{turn.question}</p>
        </MessageContent>
      </Message>
      <Message from="assistant" animateIn>
        <MessageContent>
          {activity.length > 0 ? (
            <AgentActivity
              items={activity}
              status={turn.status === 'streaming' ? 'working' : 'complete'}
              defaultOpen
              collapseOnComplete={false}
              renderWorkingStatus={() => (
                <AgentProgress label={t('ask.working')} running={turn.status === 'streaming'} />
              )}
              className="mb-2"
            />
          ) : turn.status === 'streaming' && displayed === '' ? (
            <ReasoningText
              phrases={[
                t('ask.reasoning.thinking'),
                t('ask.reasoning.context'),
                t('ask.reasoning.connecting'),
                t('ask.reasoning.forming'),
              ]}
              indicator={
                <Loader variant="ascii-line" size={14} speed={0.8} label={t('ask.thinking')} />
              }
            />
          ) : null}
          {displayed !== '' ? (
            <StreamingResponse
              status={turn.status === 'stopped' ? 'complete' : turn.status}
              showActions={false}
            >
              <AnswerMarkdown source={displayed} />
            </StreamingResponse>
          ) : null}
          {turn.status === 'complete' && !displayed ? (
            <p className="text-sm text-muted-foreground">{t('ask.complete')}</p>
          ) : null}
          {turn.status === 'stopped' ? (
            <p className="text-sm text-muted-foreground" role="status">{t('ask.stopped')}</p>
          ) : null}
          {turn.error ? (
            <p className="text-sm text-destructive" role="alert">{t(turn.error)}</p>
          ) : null}
          {citations.length > 0 ? (
            <Citations
              citations={citations}
              title={t('ask.sources')}
              idPrefix={turn.id}
              defaultOpen
              className="mt-2"
            />
          ) : null}
        </MessageContent>
      </Message>
    </>
  )
})

const AnswerMarkdown = memo(Markdown)
