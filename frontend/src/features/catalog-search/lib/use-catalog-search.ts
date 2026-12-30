import { useEffect, useMemo, useState } from 'react'
import type { Artifact } from '@/entities/artifact/model/types'
import { searchCatalog } from '../api/search-catalog'

const DEBOUNCE_MS = 200

interface Results {
  readonly hits: readonly Artifact[]
  readonly error: boolean
}

const idle = { hits: [], error: false, pending: false } as const
const loading = { ...idle, pending: true } as const

/** Cancel both the debounce and any response already being decoded. */
export function scheduleSearch(text: string, locale: string, publish: (result: Results) => void) {
  const controller = new AbortController()
  const timer = setTimeout(async () => {
    try {
      const hits = await searchCatalog(text, controller.signal, locale)
      if (!controller.signal.aborted) publish({ hits, error: false })
    } catch (error) {
      if (controller.signal.aborted) return
      console.error('catalog_search_failed', error)
      publish({ hits: [], error: true })
    }
  }, DEBOUNCE_MS)

  return () => {
    clearTimeout(timer)
    controller.abort()
  }
}

/** Only show results for the current query, including before its effect runs. */
export function useCatalogSearch(query: string, locale: string) {
  const text = query.trim()
  // A → B → A is a new request, even when the previous A already resolved.
  const request = useMemo(() => ({ text, locale }), [text, locale])
  const [result, setResult] = useState<{ request: typeof request; value: Results }>()

  useEffect(() => {
    if (!request.text) return
    return scheduleSearch(request.text, request.locale, (value) => setResult({ request, value }))
  }, [request])

  if (!text) return idle
  return result?.request === request ? { ...result.value, pending: false } : loading
}
