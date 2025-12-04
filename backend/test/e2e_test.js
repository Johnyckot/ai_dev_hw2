import axios from 'axios'
import { io } from 'socket.io-client'

// Basic integration test: create a session via REST and verify Socket.io propagation
async function run() {
  const base = 'http://localhost:3001'
  console.log('[test] Creating session...')
  let resp
  try {
    resp = await axios.post(`${base}/api/session`)
  } catch (err) {
    console.error('[test] Failed to create session:', err && err.stack ? err.stack : err)
    throw err
  }
  const sessionId = resp.data.sessionId
  console.log('[test] Session created:', sessionId)

  // small delay to allow server to fully accept socket connections
  await new Promise(r => setTimeout(r, 200))

  console.log('[test] Connecting two socket clients...')
  // Some Socket.IO servers validate Origin; include Origin header matching frontend URL
  const originHeader = 'http://localhost:5173'
  const clientOpts = { reconnection: false, transports: ['websocket'], extraHeaders: { origin: originHeader } }
  const client1 = io(base, clientOpts)
  const client2 = io(base, clientOpts)

  const expectedCode = 'console.log("hello from integration test")'

  await new Promise((resolve, reject) => {
    let connected = 0
    const timeoutMs = 15000
    const timeout = setTimeout(() => reject(new Error('Timeout connecting or waiting for update')), timeoutMs)

    function cleanup() {
      clearTimeout(timeout)
      try { client1.disconnect() } catch (e) {}
      try { client2.disconnect() } catch (e) {}
    }

    function tryEmitIfReady() {
      if (connected === 2) {
        console.log('[test] Both clients connected — emitting code update from client1')
        setTimeout(() => client1.emit('code-update', { sessionId, code: expectedCode, language: 'javascript' }), 300)
      }
    }

    client2.on('code-updated', (data) => {
      try {
        console.log('[test] client2 received code-updated event', data && typeof data.code === 'string' ? data.code.slice(0,80) : data)
        if (data && data.code && data.code.trim() === expectedCode.trim()) {
          console.log('[test] client2 received expected code update')
          cleanup()
          resolve()
        }
      } catch (err) {
        cleanup()
        reject(err)
      }
    })

    client1.on('connect', () => {
      console.log('[test] client1 connected', client1.id)
      connected += 1
      client1.emit('join-session', sessionId)
      tryEmitIfReady()
    })

    client2.on('connect', () => {
      console.log('[test] client2 connected', client2.id)
      connected += 1
      client2.emit('join-session', sessionId)
      tryEmitIfReady()
    })

    client1.on('connect_error', (err) => { console.error('[test] client1 connect_error', err); cleanup(); reject(err) })
    client2.on('connect_error', (err) => { console.error('[test] client2 connect_error', err); cleanup(); reject(err) })

    client1.on('error', (err) => { console.error('[test] client1 error', err) })
    client2.on('error', (err) => { console.error('[test] client2 error', err) })
  })

  console.log('[test] E2E integration test succeeded')
}

run().catch((err) => {
  console.error('[test] E2E test failed:', err && err.message ? err.message : err)
  process.exit(1)
})
