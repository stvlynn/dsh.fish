import type { AdaSocket, OpenAdaSocket } from '../ada/ada-client.js'

/** The Ada client owns the deadline and cancellation for both runtimes. */
export const openNodeAdaSocket: OpenAdaSocket = (url, signal) =>
  new Promise((resolve, reject) => {
    signal.throwIfAborted()
    const socket = new WebSocket(url.replace(/^https:/, 'wss:'))
    function cleanup() {
      signal.removeEventListener('abort', failed)
      socket.removeEventListener('error', failed)
      socket.removeEventListener('open', connected)
    }
    function failed() {
      cleanup()
      socket.close()
      reject(signal.reason ?? new Error('Ada WebSocket connection failed.'))
    }
    function connected() {
      cleanup()
      resolve(socket as unknown as AdaSocket)
    }
    signal.addEventListener('abort', failed)
    socket.addEventListener('error', failed)
    socket.addEventListener('open', connected)
  })
