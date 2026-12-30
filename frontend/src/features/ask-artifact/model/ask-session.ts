import type { AskStreamEvent } from '../api/ask-stream'

export interface AskCite {
  readonly repo: string
  readonly path: string
  readonly start: number
  readonly end: number
}

export interface AskFile {
  readonly repo: string
  readonly path: string
}

export type AskFailure = 'ask.rateLimited' | 'ask.unavailable' | 'ask.error'

type TurnEvent =
  | Exclude<AskStreamEvent, { type: 'error' }>
  | { type: 'error'; reason: AskFailure }
  | { type: 'stopped' }

export interface AskTurn {
  readonly id: string
  readonly question: string
  readonly answer: string
  readonly files: readonly AskFile[]
  readonly cites: readonly AskCite[]
  readonly status: 'streaming' | 'complete' | 'error' | 'stopped'
  readonly error?: AskFailure
  readonly queryId?: string
}

export interface AskSession {
  readonly queryId?: string
  readonly turns: readonly AskTurn[]
}

export function emptyAskSession(): AskSession {
  return { turns: [] }
}

export function startTurn(session: AskSession, question: string, id: string): AskSession {
  return {
    ...session,
    turns: [
      ...session.turns,
      { id, question, answer: '', files: [], cites: [], status: 'streaming' },
    ],
  }
}

export function applyAskEvent(session: AskSession, event: TurnEvent, queryId?: string): AskSession {
  const last = session.turns.at(-1)
  if (last?.status !== 'streaming') return session
  const turns = [...session.turns]

  switch (event.type) {
    case 'file':
      turns[turns.length - 1] = {
        ...last,
        files: [...last.files, { repo: event.repo, path: event.path }],
      }
      break
    case 'delta':
      turns[turns.length - 1] = { ...last, answer: last.answer + event.text }
      break
    case 'cite':
      turns[turns.length - 1] = {
        ...last,
        cites: [
          ...last.cites,
          { repo: event.repo, path: event.path, start: event.start, end: event.end },
        ],
      }
      break
    case 'done':
      turns[turns.length - 1] = { ...last, status: 'complete', queryId: queryId ?? session.queryId }
      break
    case 'stopped':
      turns[turns.length - 1] = { ...last, status: 'stopped' }
      break
    case 'error':
      turns[turns.length - 1] = { ...last, status: 'error', error: event.reason }
      break
  }

  return { queryId: queryId ?? session.queryId, turns }
}

export function githubBlobUrl(cite: AskCite): string {
  const lines =
    cite.start === cite.end ? `L${cite.start}` : `L${cite.start}-L${cite.end}`
  return `https://github.com/${cite.repo}/blob/HEAD/${cite.path}#${lines}`
}

export function deepWikiSearchUrl(queryId: string): string {
  return `https://deepwiki.com/search/${encodeURIComponent(queryId)}`
}
