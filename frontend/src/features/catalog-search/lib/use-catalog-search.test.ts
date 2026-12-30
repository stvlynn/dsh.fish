import { afterEach, describe, expect, it, vi } from 'vitest'
import { scheduleSearch } from './use-catalog-search'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('palette request ownership', () => {
  it('drops closed searches during the debounce', async () => {
    vi.useFakeTimers()
    const request = vi.fn()
    vi.stubGlobal('fetch', request)
    const cancel = scheduleSearch('pg', 'en', vi.fn())
    cancel()
    await vi.runAllTimersAsync()
    expect(request).not.toHaveBeenCalled()
  })

  it('discards a late successful decode after a locale change', async () => {
    vi.useFakeTimers()
    let finish!: (body: unknown) => void
    const pending = new Promise((resolve) => { finish = resolve })
    const request = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: () => pending })
      .mockResolvedValueOnce(Response.json({ items: [{ id: 'ja' }] }))
    vi.stubGlobal('fetch', request)
    const publish = vi.fn()
    const cancel = scheduleSearch('pg', 'en', publish)
    await vi.runAllTimersAsync()
    cancel()
    expect(request.mock.calls[0]![1].signal.aborted).toBe(true)
    scheduleSearch('pg', 'ja', publish)
    await vi.runAllTimersAsync()
    finish({ items: [{ id: 'en' }] })
    await vi.runAllTimersAsync()
    expect(publish).toHaveBeenCalledExactlyOnceWith({ hits: [{ id: 'ja' }], error: false })
  })
})
