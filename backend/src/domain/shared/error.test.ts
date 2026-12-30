import { expect, it, vi } from 'vitest'
import { isDomainError } from './error'

it('recognizes a missing entity from a separately bundled domain module', async () => {
  vi.resetModules()
  const { DomainError } = await import('./error')
  const missing = DomainError.notFound('Missing artifact')
  expect(isDomainError(missing)).toBe(true)
  expect(isDomainError(Object.assign(new Error('Storage error'), { code: 'NOT_FOUND' }))).toBe(false)
  expect(isDomainError({ name: 'DomainError', code: 'NOT_FOUND', details: {} })).toBe(false)
})
