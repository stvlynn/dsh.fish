import { describe, expect, it } from 'vitest'
import { requireActor, requireAdmin, requireInteractiveSession, type Actor } from './account.js'

function actor(channel: Actor['channel'], isAdmin: boolean): Actor {
  return { channel, account: { id: 'account', displayName: 'Reader', isAdmin } }
}

describe('administrator access', () => {
  it('requires authentication', () => {
    expect(() => requireAdmin(undefined)).toThrow(expect.objectContaining({ code: 'UNAUTHENTICATED' }))
  })

  it('allows an administrator using an interactive session', () => {
    const admin = actor('session', true)
    expect(requireAdmin(admin)).toBe(admin)
  })

  it('denies an ordinary browser session', () => {
    expect(() => requireAdmin(actor('session', false))).toThrow(expect.objectContaining({ code: 'FORBIDDEN' }))
  })

  it.each([false, true])('keeps a device grant limited to its own scope even with isAdmin=%s', (isAdmin) => {
    const device = actor('device-token', isAdmin)
    expect(requireActor(device)).toBe(device)
    expect(() => requireInteractiveSession(device)).toThrow(expect.objectContaining({ code: 'FORBIDDEN' }))
    expect(() => requireAdmin(device)).toThrow(expect.objectContaining({ code: 'FORBIDDEN' }))
  })
})
