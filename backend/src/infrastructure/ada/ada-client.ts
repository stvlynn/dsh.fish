import { DomainError } from '../../domain/shared/error.js'
import type {
  ArtifactAskInput,
  ArtifactAskPort,
  ArtifactAskSession,
  AskEvent,
} from '../../application/port/artifact-ask.js'

export const ADA_QUERY_URL = 'https://api.devin.ai/ada/query'
export const ADA_WS_PATH = 'https://api.devin.ai/ada/ws/query/'

export const ADA_CONNECT_TIMEOUT_MS = 10_000
export const ADA_IDLE_TIMEOUT_MS = 30_000
export const ADA_TOTAL_TIMEOUT_MS = 60_000

const CITE =
  /<cite\s+repo="([^"]+)"\s+path="([^"]+)"\s+start="(\d+)"\s+end="(\d+)"\s*\/>/g

export type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>

/**
 * Minimal socket the Ada client reads. Workers `WebSocket` and the test fake
 * both satisfy this; the production opener uses `fetch` Upgrade.
 */
export interface AdaSocket {
  addEventListener(
    type: 'message' | 'open' | 'close' | 'error',
    listener: (event: { data?: unknown }) => void,
  ): void
  close(): void
}

export type OpenAdaSocket = (url: string, signal: AbortSignal) => Promise<AdaSocket>

export interface AdaClientOptions {
  readonly fetch?: FetchLike
  readonly openSocket?: OpenAdaSocket
  readonly now?: () => number
  readonly connectTimeoutMs?: number
  readonly idleTimeoutMs?: number
  readonly totalTimeoutMs?: number
}

/**
 * Unofficial Ada proxy: POST to queue a Fast query, then stream mapped frames
 * from the query WebSocket. Ada JSON never leaves this module.
 */
export class AdaClient implements ArtifactAskPort {
  private readonly fetch: FetchLike
  private readonly openSocket: OpenAdaSocket
  private readonly now: () => number
  private readonly connectTimeoutMs: number
  private readonly idleTimeoutMs: number
  private readonly totalTimeoutMs: number

  constructor(options: AdaClientOptions = {}) {
    this.fetch = options.fetch ?? globalThis.fetch.bind(globalThis)
    this.openSocket = options.openSocket ?? defaultOpenSocket(this.fetch)
    this.now = options.now ?? Date.now
    this.connectTimeoutMs = options.connectTimeoutMs ?? ADA_CONNECT_TIMEOUT_MS
    this.idleTimeoutMs = options.idleTimeoutMs ?? ADA_IDLE_TIMEOUT_MS
    this.totalTimeoutMs = options.totalTimeoutMs ?? ADA_TOTAL_TIMEOUT_MS
  }

  async start(input: ArtifactAskInput): Promise<ArtifactAskSession> {
    const queryId = input.queryId?.trim() || adaQueryId(input.question)
    const started = this.now()
    const deadline = new AbortController()
    const signal = input.signal ? AbortSignal.any([input.signal, deadline.signal]) : deadline.signal
    const timer = setTimeout(() => deadline.abort(), this.totalTimeoutMs)
    let response: Response
    try {
      response = await this.fetch(ADA_QUERY_URL, {
        signal,
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          mode: 'fast',
          user_query: input.question,
          keywords: [],
          repo_names: [input.repoName],
          additional_context: '',
          query_id: queryId,
          use_notes: false,
          generate_summary: false,
          source: input.source,
        }),
      })
    } catch (error) {
      if (!deadline.signal.aborted) throw error
      throw DomainError.unavailable('The Q&A service timed out.', { phase: 'query' })
    } finally {
      clearTimeout(timer)
    }

    if (response.status === 429 || response.status >= 500) {
      const retryAfter = parseRetryAfter(response.headers.get('retry-after'))
      console.info(
        JSON.stringify({
          event: 'ada_query',
          queryId,
          status: response.status,
          durationMs: this.now() - started,
        }),
      )
      throw DomainError.unavailable('The Q&A service is temporarily unavailable.', {
        ...(retryAfter === undefined ? {} : { retryAfter }),
        ...(response.status === 429 ? { rateLimited: true } : {}),
      })
    }

    if (!response.ok) {
      console.info(
        JSON.stringify({
          event: 'ada_query',
          queryId,
          status: response.status,
          durationMs: this.now() - started,
        }),
      )
      throw DomainError.unavailable('The Q&A service is temporarily unavailable.', {
        status: response.status,
      })
    }

    const remaining = this.totalTimeoutMs - (this.now() - started)
    if (remaining <= 0) throw DomainError.unavailable('The Q&A service timed out.', { phase: 'query' })
    const socket = await this.connect(queryId, Math.min(remaining, this.connectTimeoutMs), input.signal)
    return {
      queryId,
      events: this.subscribe(queryId, started, socket, input.signal),
    }
  }

  private subscribe(
    queryId: string,
    started: number,
    socket: AdaSocket,
    signal?: AbortSignal,
  ): AsyncIterable<AskEvent> {
    let queue: AskEvent[] = []
    let notify: (() => void) | undefined
    const wake = () => notify?.()
    let lastMessageAt = this.now()
    socket.addEventListener('message', (event) => {
      lastMessageAt = this.now()
      const raw = typeof event.data === 'string' ? event.data : String(event.data ?? '')
      for (const mapped of mapAdaFrame(raw)) queue.push(mapped)
      wake()
    })
    const onDisconnect = () => {
      queue.push({ type: 'error', message: 'The Q&A service is temporarily unavailable.' })
      wake()
    }
    socket.addEventListener('close', onDisconnect)
    socket.addEventListener('error', onDisconnect)

    const { now, idleTimeoutMs, totalTimeoutMs } = this
    return {
      async *[Symbol.asyncIterator]() {
        let finished = false
        signal?.addEventListener('abort', wake)
        try {
          while (!signal?.aborted) {
            const time = now()
            const remaining = Math.min(started + totalTimeoutMs, lastMessageAt + idleTimeoutMs) - time
            if (remaining <= 0) {
              yield { type: 'error', message: 'The Q&A service timed out.' }
              return
            }
            if (queue.length === 0) {
              // A token, timeout and cancellation all release the same waiter.
              // Retaining one idle timer per delta can exhaust Worker limits.
              await new Promise<void>((resolve) => {
                const timer = setTimeout(wake, remaining)
                notify = () => {
                  clearTimeout(timer)
                  notify = undefined
                  resolve()
                }
              })
              continue
            }

            const batch = queue
            queue = []
            for (const event of batch) {
              if (signal?.aborted) return
              finished = event.type === 'done' || event.type === 'error'
              yield event
              if (finished) return
            }
          }
        } finally {
          signal?.removeEventListener('abort', wake)
          socket.close()
          console.info(
            JSON.stringify({
              event: 'ada_query',
              queryId,
              status: finished ? 'closed' : 'aborted',
              durationMs: now() - started,
            }),
          )
        }
      },
    }
  }

  private async connect(queryId: string, timeoutMs: number, parent?: AbortSignal): Promise<AdaSocket> {
    const url = `${ADA_WS_PATH}${encodeURIComponent(queryId)}`
    const deadline = new AbortController()
    const signal = parent ? AbortSignal.any([parent, deadline.signal]) : deadline.signal
    signal.throwIfAborted()
    const timer = setTimeout(() => deadline.abort(), Math.max(0, timeoutMs))
    let rejectAbort: () => void
    try {
      return await new Promise<AdaSocket>((resolve, reject) => {
        rejectAbort = () => reject(signal.reason)
        signal.addEventListener('abort', rejectAbort)
        this.openSocket(url, signal).then((socket) => {
          // An upgrade may already be completing when the deadline wins.
          if (signal.aborted) socket.close()
          else resolve(socket)
        }, reject)
      })
    } catch (error) {
      if (deadline.signal.aborted) {
        throw DomainError.unavailable('The Q&A service timed out.', { phase: 'connect' })
      }
      if (error instanceof DomainError || parent?.aborted) throw error
      throw DomainError.unavailable('The Q&A service is temporarily unavailable.', { phase: 'websocket' })
    } finally {
      clearTimeout(timer)
      signal.removeEventListener('abort', rejectAbort!)
    }
  }
}

function defaultOpenSocket(fetchImpl: FetchLike): OpenAdaSocket {
  return async (url, signal) => {
    const response = await fetchImpl(url, { headers: { Upgrade: 'websocket' }, signal })
    const socket = (response as Response & { webSocket?: AdaSocket & { accept?: () => void } })
      .webSocket
    if (!socket) {
      throw DomainError.unavailable('The Q&A service is temporarily unavailable.', {
        phase: 'websocket',
      })
    }
    socket.accept?.()
    return socket
  }
}

/**
 * Ada's frontend id: slug of the first 30 sanitized characters, underscore, UUID.
 */
export function adaQueryId(question: string, uuid: string = crypto.randomUUID()): string {
  const slug =
    question
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 30)
      .replace(/-+$/g, '') || 'ask'
  return `${slug}_${uuid}`
}

export function mapAdaFrame(raw: string): AskEvent[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return []
  }
  if (typeof parsed !== 'object' || parsed === null) return []
  const frame = parsed as Record<string, unknown>
  const events: AskEvent[] = []

  const files = frame.file_contents
  if (Array.isArray(files)) {
    if (typeof files[0] === 'string' && typeof files[1] === 'string') {
      events.push({ type: 'file', repo: files[0], path: files[1] })
    } else {
      for (const entry of files) {
        if (Array.isArray(entry) && typeof entry[0] === 'string' && typeof entry[1] === 'string') {
          events.push({ type: 'file', repo: entry[0], path: entry[1] })
        }
      }
    }
  }

  const chunk = chunkText(frame)
  if (chunk !== undefined) {
    events.push(...splitCites(chunk))
  }

  if (frame.type === 'done' || frame.done === true || frame.state === 'done') {
    events.push({ type: 'done' })
  }

  return events
}

function chunkText(frame: Record<string, unknown>): string | undefined {
  // Live Ada Fast frames are `{ type: "chunk", data: "<token>" }`. The other
  // shapes are recorded fixtures and older public clients.
  if (frame.type === 'chunk' && typeof frame.data === 'string') return frame.data
  if (typeof frame.chunk === 'string') return frame.chunk
  if (frame.type === 'chunk' && typeof frame.text === 'string') return frame.text
  if (frame.type === 'chunk' && typeof frame.delta === 'string') return frame.delta
  if (typeof frame.chunk === 'object' && frame.chunk !== null) {
    const inner = frame.chunk as Record<string, unknown>
    if (typeof inner.text === 'string') return inner.text
    if (typeof inner.data === 'string') return inner.data
  }
  return undefined
}

export function splitCites(text: string): AskEvent[] {
  const events: AskEvent[] = []
  let stripped = text
  const cites = [...text.matchAll(CITE)]
  for (const match of cites) {
    events.push({
      type: 'cite',
      repo: match[1]!,
      path: match[2]!,
      start: Number(match[3]),
      end: Number(match[4]),
    })
  }
  stripped = text.replace(CITE, '')
  if (stripped.length > 0) {
    events.push({ type: 'delta', text: stripped })
  }
  return events
}

export function parseRetryAfter(value: string | null): number | undefined {
  if (value === null || value.trim() === '') return undefined
  const seconds = Number(value)
  if (Number.isFinite(seconds) && seconds >= 0) return Math.floor(seconds)
  const when = Date.parse(value)
  if (Number.isNaN(when)) return undefined
  return Math.max(0, Math.ceil((when - Date.now()) / 1000))
}
