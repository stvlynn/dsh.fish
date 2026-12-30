import { afterEach, describe, expect, it, vi } from 'vitest'
import { createDisplayQueue } from './use-display-clock'
import { HIDDEN_DRAIN_MS, MAX_PENDING_GRAPHENES } from '../stream-display-clock'

function fixture() {
  vi.useFakeTimers()
  const document = Object.assign(new EventTarget(), { hidden: false })
  const paint = vi.fn()
  const frames = new Map<number, FrameRequestCallback>()
  let count = 0
  vi.stubGlobal('document', document)
  vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => {
    frames.set(++count, fn)
    return count
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id))
  const clock = createDisplayQueue(paint)
  return { document, paint, frames, clock }
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('streaming frame lifetime', () => {
  it('keeps one frame through a burst, then paints whole graphemes', () => {
    const { clock, frames, paint } = fixture()
    const family = '👨‍👦'
    clock.enqueue(family)
    clock.enqueue(family + 'A')
    clock.enqueue(family + 'AB')
    expect([...frames.keys()]).toEqual([1])
    frames.get(1)!(performance.now() + 51)
    frames.delete(1)
    expect(paint).toHaveBeenCalledWith(family.length)
    expect(frames.size).toBe(1)
    clock.dispose()
    expect(frames.size).toBe(0)
  })

  it('flushes a large backlog and a replacement without an intermediate frame', () => {
    const { clock, paint, frames } = fixture()
    const text = '文'.repeat(MAX_PENDING_GRAPHENES + 1)
    clock.enqueue('文')
    clock.enqueue(text)
    expect(paint).toHaveBeenLastCalledWith(text.length)
    expect(frames.size).toBe(0)
    clock.enqueue('new')
    expect(paint).toHaveBeenLastCalledWith(3)
    clock.dispose()
  })

  it('drains once per hidden burst and never publishes after disposal', () => {
    const { clock, document, paint, frames } = fixture()
    clock.enqueue('a')
    document.hidden = true
    document.dispatchEvent(new Event('visibilitychange'))
    expect(frames.size).toBe(0)
    expect(paint).toHaveBeenLastCalledWith(1)
    clock.enqueue('ab')
    clock.enqueue('abc')
    expect(vi.getTimerCount()).toBe(1)
    vi.advanceTimersByTime(HIDDEN_DRAIN_MS)
    expect(paint).toHaveBeenLastCalledWith(3)
    clock.enqueue('abcd')
    clock.dispose()
    expect(vi.getTimerCount()).toBe(0)
    document.dispatchEvent(new Event('visibilitychange'))
    expect(paint).toHaveBeenCalledTimes(2)
  })
})
