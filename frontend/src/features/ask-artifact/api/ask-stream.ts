export type AskEventType = 'file' | 'delta' | 'cite' | 'done' | 'error'

export type AskStreamEvent =
  | { type: 'file'; repo: string; path: string }
  | { type: 'delta'; text: string }
  | { type: 'cite'; repo: string; path: string; start: number; end: number }
  | { type: 'done' }
  | { type: 'error'; message: string }

export interface AskRequest {
  readonly artifactId: string
  readonly signal?: AbortSignal
  readonly question: string
  readonly queryId?: string
}

export class AskHttpError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'AskHttpError'
  }
}

/**
 * POST the ask endpoint and yield mapped SSE events. Follow-ups pass the
 * previous `queryId` so Ada keeps the thread.
 */
export async function startAskStream(
  input: AskRequest,
  fetchImpl: typeof fetch = fetch,
): Promise<{ queryId: string | undefined; events: AsyncIterable<AskStreamEvent> }> {
  const response = await fetchImpl(`/api/v1/artifacts/${encodeURIComponent(input.artifactId)}/ask`, {
    method: 'POST',
    signal: input.signal,
    headers: { 'content-type': 'application/json', accept: 'text/event-stream' },
    body: JSON.stringify({
      question: input.question,
      ...(input.queryId === undefined ? {} : { queryId: input.queryId }),
    }),
  })

  if (!response.ok) {
    throw await askHttpError(response)
  }

  const queryId = response.headers.get('X-Ask-Query-Id') ?? input.queryId
  const body = response.body
  if (body === null) {
    throw new AskHttpError('UNAVAILABLE', 'The Q&A service is temporarily unavailable.', 503)
  }

  return { queryId: queryId ?? undefined, events: readSse(body) }
}

export async function* readSse(body: ReadableStream<Uint8Array>): AsyncIterable<AskStreamEvent> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let exhausted = false
  try {
    while (true) {
      const { done, value } = await reader.read()
      exhausted = done
      buffer += decoder.decode(value, { stream: !done })
      const frames = buffer.split(/\r?\n\r?\n/)
      if (!done) buffer = frames.pop()!
      for (const frame of frames) {
        if (frame === '') continue
        const event = parseSseFrame(frame)
        if (event === undefined) continue
        yield event
        if (event.type === 'done' || event.type === 'error') return
      }
      if (done) return
    }
  } finally {
    try {
      if (!exhausted) await reader.cancel()
    } finally {
      reader.releaseLock()
    }
  }
}

export function parseSseFrame(frame: string): AskStreamEvent | undefined {
  let eventName = 'message'
  const dataLines: string[] = []
  for (const line of frame.split(/\r?\n/)) {
    if (line.startsWith('event:')) eventName = line.slice('event:'.length).trim()
    else if (line.startsWith('data:')) dataLines.push(line.slice('data:'.length).trim())
  }
  if (dataLines.length === 0 && eventName === 'message') return undefined
  const raw = dataLines.join('\n')
  let data: Record<string, unknown> = {}
  if (raw !== '') {
    try {
      const payload: unknown = JSON.parse(raw)
      if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) return undefined
      data = payload as Record<string, unknown>
    } catch {
      return undefined
    }
  }
  return toAskEvent(eventName, data)
}

export function toAskEvent(type: string, data: Record<string, unknown>): AskStreamEvent | undefined {
  switch (type) {
    case 'file':
      return typeof data.repo === 'string' && typeof data.path === 'string'
        ? { type: 'file', repo: data.repo, path: data.path }
        : undefined
    case 'delta':
      return typeof data.text === 'string' ? { type: 'delta', text: data.text } : undefined
    case 'cite':
      return typeof data.repo === 'string' &&
        typeof data.path === 'string' &&
        typeof data.start === 'number' &&
        typeof data.end === 'number'
        ? { type: 'cite', repo: data.repo, path: data.path, start: data.start, end: data.end }
        : undefined
    case 'done':
      return { type: 'done' }
    case 'error':
      return {
        type: 'error',
        message: typeof data.message === 'string' ? data.message : 'The answer could not be completed.',
      }
    default:
      return undefined
  }
}

async function askHttpError(response: Response): Promise<AskHttpError> {
  const fallback = new AskHttpError('UNAVAILABLE', 'The Q&A service is temporarily unavailable.', response.status)
  try {
    const body = (await response.json()) as { error?: { code?: string; message?: string } }
    if (typeof body.error?.code === 'string') {
      return new AskHttpError(
        body.error.code,
        typeof body.error.message === 'string' ? body.error.message : fallback.message,
        response.status,
      )
    }
  } catch {
    return fallback
  }
  return fallback
}
