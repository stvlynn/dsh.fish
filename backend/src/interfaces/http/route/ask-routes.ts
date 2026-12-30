import { Hono } from 'hono'
import { z } from 'zod'
import { ASK_QUESTION_MAX_CHARS } from '../../../application/use-case/ask-artifact.js'
import type { AskEvent } from '../../../application/port/artifact-ask.js'
import { isDomainError } from '../../../domain/shared/error.js'
import { toApiError } from '../error-mapper.js'
import type { HubBindings } from '../app.js'

const askBody = z.object({
  question: z.string().min(1).max(ASK_QUESTION_MAX_CHARS),
  queryId: z.string().min(1).max(200).optional(),
})

/**
 * Streaming ask. Pre-stream failures keep the JSON error envelope; a started
 * stream is `text/event-stream` with mapped Ada events.
 */
export function askRoutes() {
  const routes = new Hono<HubBindings>()

  routes.post('/artifacts/:id/ask', async (context) => {
    const parsed = askBody.parse(await context.req.json())
    const downstream = new AbortController()
    const signal = AbortSignal.any([context.req.raw.signal, downstream.signal])
    const session = await context.get('container').useCases.askArtifact.execute({
      artifactId: context.req.param('id'),
      question: parsed.question,
      signal,
      ...(parsed.queryId === undefined ? {} : { queryId: parsed.queryId }),
      ip: clientIp(context.req.header('cf-connecting-ip')),
    })

    const body = sseStream(session.events, downstream, signal)
    return new Response(body, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        // `no-transform` plus Cloudflare's `Content-Encoding: none` keep the
        // edge from gzip/brotli-buffering the stream into one blob.
        'Cache-Control': 'no-cache, no-store, no-transform',
        'Content-Encoding': 'none',
        'X-Accel-Buffering': 'no',
        'X-Ask-Query-Id': session.queryId,
      },
    })
  })

  return routes
}

export function clientIp(connecting: string | undefined): string {
  const value = connecting?.trim()
  return value === undefined || value === '' ? 'unknown' : value
}

export function formatSse(event: AskEvent): string {
  const { type, ...data } = event
  return `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`
}

function sseStream(
  events: AsyncIterable<AskEvent>,
  downstream: AbortController,
  signal: AbortSignal,
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder()
  return new ReadableStream({
    async start(controller) {
      const send = (event: AskEvent) => controller.enqueue(encoder.encode(formatSse(event)))
      try {
        // Flush the headers before the upstream scan produces its first token.
        controller.enqueue(encoder.encode(': ask\n\n'))
        for await (const event of events) {
          if (signal.aborted) return
          send(event)
          if (event.type === 'done' || event.type === 'error') return
        }
        if (!signal.aborted) send({ type: 'error', message: 'The answer could not be completed.' })
      } catch (error) {
        if (signal.aborted) return
        const message = isDomainError(error) ? toApiError(error).body.error.message : 'Unexpected server error.'
        send({ type: 'error', message })
      } finally {
        // A cancelled response is already closed, even during a pending read.
        if (!downstream.signal.aborted) controller.close()
      }
    },
    cancel() {
      downstream.abort()
    },
  })
}
