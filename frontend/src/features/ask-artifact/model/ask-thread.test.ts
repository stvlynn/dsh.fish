import { describe, expect, it, vi } from 'vitest'
import { AskHttpError, readSse, type AskRequest, type AskStreamEvent } from '../api/ask-stream'
import { createAskThread } from './ask-thread'

async function* frames(...events: AskStreamEvent[]) {
  yield* events
}

describe('per-plugin Q&A', () => {
  it('submits once across double clicks, remounts and a suggestion while busy', async () => {
    const start = vi.fn(async (_: AskRequest) => ({
      queryId: 'first',
      events: frames({ type: 'done' }),
    }))
    const thread = createAskThread('one', start)
    const unmount = thread.subscribe(vi.fn())
    const sending = thread.send('one')
    void thread.send('one')
    unmount()
    const display = vi.fn()
    thread.subscribe(display)
    thread.suggest('two')
    await sending
    expect(start).toHaveBeenCalledTimes(1)
    expect(display).toHaveBeenCalled()
    expect(thread.getSnapshot()).toMatchObject({
      draft: 'two',
      session: { turns: [{ status: 'complete', question: 'one' }] },
    })
    const first = thread.getSnapshot().session.turns[0]
    await thread.send('two')
    expect(start.mock.calls[1]?.[0]).toMatchObject({ artifactId: 'one', question: 'two', queryId: 'first' })
    expect(thread.getSnapshot().session.turns[0]).toBe(first)
  })

  it('never lets an aborted response finish a later turn', async () => {
    const start = vi.fn(async ({ question }: AskRequest) => ({
      queryId: question, events: frames({ type: 'delta', text: question }, { type: 'done' }),
    }))
    const thread = createAskThread('one', start)
    const stale = thread.send('stale')
    thread.stop()
    expect(start.mock.calls[0]?.[0].signal?.aborted).toBe(true)
    await Promise.all([stale, thread.send('fresh')])
    expect(thread.getSnapshot().session).toMatchObject({
      queryId: 'fresh',
      turns: [{ status: 'stopped', answer: '' }, { status: 'complete', answer: 'fresh' }],
    })
  })

  it('keeps an edited draft and partial answer after an early EOF', async () => {
    const thread = createAskThread('one', async () => ({
      queryId: 'first', events: frames({ type: 'delta', text: 'partial' }),
    }))
    const sending = thread.send('original')
    thread.setDraft('new work')
    await sending
    expect(thread.getSnapshot()).toMatchObject({
      draft: 'new work',
      session: { turns: [{ status: 'error', answer: 'partial', error: 'ask.error' }] },
    })
  })

  it('restores a rejected question only when the user has not typed a replacement', async () => {
    const thread = createAskThread('one', async () => {
      throw new AskHttpError('RATE_LIMITED', 'slow down', 429)
    })
    await thread.send('retry')
    expect(thread.getSnapshot()).toMatchObject({
      draft: 'retry',
      session: { turns: [{ status: 'error', error: 'ask.rateLimited' }] },
    })
    const pending = thread.send('retry')
    thread.setDraft('new work')
    await pending
    expect(thread.getSnapshot().draft).toBe('new work')
  })
})

describe('SSE lifetime', () => {
  it('handles split CRLF and UTF-8, discards malformed JSON and cancels after the terminal frame', async () => {
    const bytes = new TextEncoder().encode(
      'event: delta\r\ndata: null\r\n\r\nevent: delta\r\ndata: {"text":"🐋"}\r\n\r\nevent: done\r\ndata: {}\r\n\r\n',
    )
    const cancel = vi.fn()
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const byte of bytes) controller.enqueue(new Uint8Array([byte]))
      },
      cancel,
    })
    const events = []
    for await (const frame of readSse(stream)) events.push(frame)
    expect(events).toEqual([{ type: 'delta', text: '🐋' }, { type: 'done' }])
    expect(cancel).toHaveBeenCalledOnce()
    expect(stream.locked).toBe(false)
  })
})
