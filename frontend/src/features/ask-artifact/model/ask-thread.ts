import { AskHttpError, startAskStream } from '../api/ask-stream'
import { applyAskEvent, emptyAskSession, startTurn, type AskSession, type AskFailure } from './ask-session'

interface ThreadState {
  readonly session: AskSession
  readonly draft: string
}

function failureKey(error: unknown): AskFailure {
  if (error instanceof AskHttpError) {
    if (error.code === 'RATE_LIMITED' || error.status === 429) return 'ask.rateLimited'
    if (error.code === 'UNAVAILABLE' || error.status === 503) return 'ask.unavailable'
  }
  return 'ask.error'
}

/**
 * One owner per plugin. The column and sheet can unmount independently.
 * Only the active transport can publish into this conversation.
 */
export function createAskThread(artifactId: string, start = startAskStream) {
  let state: ThreadState = { session: emptyAskSession(), draft: '' }
  let active: AbortController | undefined
  const listeners = new Set<() => void>()

  function publish(next: ThreadState) {
    state = next
    for (const notify of listeners) notify()
  }

  function setDraft(draft: string) {
    if (draft !== state.draft) publish({ ...state, draft })
  }

  function stop() {
    const request = active
    if (!request) return
    active = undefined
    request.abort()
    publish({ ...state, session: applyAskEvent(state.session, { type: 'stopped' }) })
  }

  async function send(value: string) {
    const question = value.trim()
    if (!question || active) return
    const { session } = state
    const request = new AbortController()
    active = request
    const turnId = `ask-turn-${session.turns.length}`
    publish({ draft: '', session: startTurn(session, question, turnId) })

    function fail(reason: AskFailure) {
      active = undefined
      publish({
        draft: state.draft || question,
        session: applyAskEvent(state.session, { type: 'error', reason }),
      })
    }

    try {
      const { events, queryId } = await start({
        artifactId, question, queryId: session.queryId, signal: request.signal,
      })
      for await (const event of events) {
        if (request.signal.aborted) return
        if (event.type === 'error') return fail('ask.error')
        if (event.type === 'done') active = undefined
        publish({ ...state, session: applyAskEvent(state.session, event, queryId) })
        if (event.type === 'done') return
      }
      // EOF without a terminal event is a partial answer, never a completion.
      if (active === request) fail('ask.error')
    } catch (error) {
      if (active === request) fail(failureKey(error))
    }
  }

  return {
    getSnapshot: () => state,
    subscribe(notify: () => void) {
      listeners.add(notify)
      return () => { listeners.delete(notify) }
    },
    setDraft,
    send,
    stop,
    suggest(question: string) {
      if (active) setDraft(question)
      else void send(question)
    },
  }
}

export type AskThread = ReturnType<typeof createAskThread>
