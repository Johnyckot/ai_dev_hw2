import axios from 'axios'
import { io } from 'socket.io-client'

async function run() {
  const base = 'http://localhost:3001'
  console.log('Creating session...')
  const resp = await axios.post(`${base}/api/session`)
  const sessionId = resp.data.sessionId
  console.log('Session created:', sessionId)

  console.log('Connecting two socket clients...')
  const client1 = io(base, { reconnection: false })
  const client2 = io(base, { reconnection: false })

  await new Promise((resolve, reject) => {
    let connected = 0
    const timeout = setTimeout(() => reject(new Error('Timeout connecting clients')), 7000)

    function tryStart() {
      if (connected === 2) {
        clearTimeout(timeout)
        // client2 listens for updates
        client2.on('code-updated', (data) => {
          console.log('client2 received code update:', data.code)
          cleanup()
          resolve()
        })

        // client1 emits update
        setTimeout(() => {
          client1.emit('code-update', { sessionId, code: 'console.log("hello world")', language: 'javascript' })
        }, 300)
      }
    }

    client1.on('connect', () => { connected += 1; client1.emit('join-session', sessionId); tryStart() })
    client2.on('connect', () => { connected += 1; client2.emit('join-session', sessionId); tryStart() })

    client1.on('connect_error', (err) => reject(err))
    client2.on('connect_error', (err) => reject(err))

    function cleanup() {
      try { client1.disconnect() } catch (e) {}
      try { client2.disconnect() } catch (e) {}
    }
  })

  console.log('E2E test succeeded')
}

run().catch((err) => {
  console.error('E2E test failed:', err.message || err)
  process.exit(1)
})
