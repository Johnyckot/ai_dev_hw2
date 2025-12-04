import { useState, useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { io } from 'socket.io-client'
import CodeEditor from '../components/CodeEditor'
import UserList from '../components/UserList'
import Console from '../components/Console'
import '../styles/Session.css'

export default function Session() {
  const { sessionId } = useParams()
  const [code, setCode] = useState('')
  const [language, setLanguage] = useState('javascript')
  const [users, setUsers] = useState(1)
  const [consoleOutput, setConsoleOutput] = useState([])
  const socketRef = useRef(null)

  useEffect(() => {
    // Initialize socket connection
    socketRef.current = io(undefined, {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5
    })

    socketRef.current.on('connect', () => {
      console.log('Connected to server')
      socketRef.current.emit('join-session', sessionId)
    })

    socketRef.current.on('load-code', (data) => {
      setCode(data.code)
      setLanguage(data.language)
    })

    socketRef.current.on('code-updated', (data) => {
      setCode(data.code)
      if (data.language) setLanguage(data.language)
    })

    socketRef.current.on('user-joined', (data) => {
      setUsers(data.userCount)
      setConsoleOutput(prev => [...prev, {
        type: 'info',
        message: `User joined (Total: ${data.userCount})`
      }])
    })

    socketRef.current.on('user-left', (data) => {
      setUsers(data.userCount)
      setConsoleOutput(prev => [...prev, {
        type: 'info',
        message: `User left (Total: ${data.userCount})`
      }])
    })

    socketRef.current.on('code-execution', (data) => {
      setConsoleOutput(prev => [...prev, {
        type: 'execution',
        message: `Code execution started at ${new Date(data.timestamp).toLocaleTimeString()}`
      }])
    })

    socketRef.current.on('code-execution-result', (data) => {
      const { result, timestamp } = data
      if (!result) return
      const msg = result.success 
        ? (result.output || '(no output)')
        : (result.error || 'Unknown error')
      setConsoleOutput(prev => [...prev, {
        type: result.success ? 'execution' : 'error',
        message: `[${new Date(timestamp).toLocaleTimeString()}] ${msg}`
      }])
    })

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect()
      }
    }
  }, [sessionId])

  const handleCodeChange = (newCode) => {
    setCode(newCode)
    if (socketRef.current) {
      socketRef.current.emit('code-update', {
        sessionId,
        code: newCode,
        language
      })
    }
  }

  const handleLanguageChange = (newLanguage) => {
    setLanguage(newLanguage)
    if (socketRef.current) {
      socketRef.current.emit('code-update', {
        sessionId,
        code,
        language: newLanguage
      })
    }
  }

  const handleExecuteCode = () => {
    if (!socketRef.current) return

    // Emit execute request (notify others)
    socketRef.current.emit('execute-code', {
      sessionId,
      code,
      language
    })

    // For safety and speed, execute JavaScript in a sandboxed iframe in-browser
    if (language === 'javascript' || language === 'typescript') {
      runCodeInSandbox(code, 10000)
        .then((output) => {
          const result = { success: true, output }
          // show locally
          const displayMsg = output || '(execution completed with no output)'
          setConsoleOutput(prev => [...prev, { type: 'execution', message: displayMsg }])
          // broadcast result to other clients via server
          socketRef.current.emit('code-execution-result', { sessionId, result })
        })
        .catch((err) => {
          const result = { success: false, error: err.message || String(err) }
          setConsoleOutput(prev => [...prev, { type: 'error', message: result.error }])
          socketRef.current.emit('code-execution-result', { sessionId, result })
        })
    } else {
      // Non-JS execution not implemented yet
      const message = `Execution for language '${language}' is not supported in-browser yet.`
      setConsoleOutput(prev => [...prev, { type: 'info', message }])
    }
  }

  // Run JS in sandboxed iframe and capture console.log and errors
  const runCodeInSandbox = (source, timeout = 10000) => {
    return new Promise((resolve, reject) => {
      const iframe = document.createElement('iframe')
      iframe.style.display = 'none'
      // Use srcdoc to avoid origin issues; allow-same-origin enables postMessage
      iframe.sandbox.add('allow-scripts')
      iframe.sandbox.add('allow-same-origin')

      let finished = false
      const logs = []
      let resultValue = ''

      const listener = (event) => {
        if (event.source !== iframe.contentWindow) return
        const data = event.data || {}
        console.log('Received from iframe:', data)
        if (data.type === 'log') {
          logs.push(String(data.payload))
        } else if (data.type === 'done') {
          cleanup()
          finished = true
          resultValue = data.payload || ''
          const out = logs.length ? logs.join('\n') : resultValue
          resolve(out || '✓ Code executed successfully')
        } else if (data.type === 'error') {
          cleanup()
          finished = true
          reject(new Error(data.payload || 'Error during execution'))
        }
      }

      function cleanup() {
        window.removeEventListener('message', listener)
        clearTimeout(kill)
        try { document.body.removeChild(iframe) } catch (e) {}
      }

      window.addEventListener('message', listener)

      const kill = setTimeout(() => {
        if (finished) return
        cleanup()
        reject(new Error('Execution timed out (>10s)'))
      }, timeout)

      // Wrap the user source in an async IIFE so `await` works and we can capture logs as they happen.
      const safeSource = source.replace(/<\//g, '<\\/')
      const wrapped = `
        (function(){
          function send(type, payload){ 
            try { parent.postMessage({ type, payload }, '*'); } catch(e) { console.error('postMessage error:', e); }
          }
          ['log','info','warn','error'].forEach((fn)=>{
            const original = console[fn] || console.log;
            console[fn] = function(){ 
              try { send('log', Array.from(arguments).map(String).join(' ')); } catch(e){}
              original.apply(console, arguments); 
            }
          });
          window.onerror = function(message, src, line, col, err){ send('error', message + (err && err.stack ? '\\n' + err.stack : '')); return true; };
          (async function(){
            try {
              const result = await (async function(){\n${safeSource}\n})();
              if (result !== undefined) send('log', '=> ' + String(result));
              send('done', result === undefined ? '' : String(result));
            } catch(e) {
              const errMsg = (e && e.message ? e.message : String(e)) + (e && e.stack ? '\\n' + e.stack : '');
              send('error', errMsg);
            }
          })();
        })();
      `

      console.log('Creating iframe with wrapped code...')
      iframe.srcdoc = `<html><body><script>${wrapped} <\/script></body></html>`
      document.body.appendChild(iframe)
    })
  }

  return (
    <div className="session-container">
      <div className="session-header">
        <div className="header-info">
          <h1>Coding Session</h1>
          <code className="session-id">Session: {sessionId.substring(0, 8)}...</code>
        </div>
        <div className="header-stats">
          <span className="user-count">👥 {users} user{users !== 1 ? 's' : ''}</span>
        </div>
      </div>

      <div className="session-content">
        <div className="editor-section">
          <CodeEditor 
            code={code}
            language={language}
            onCodeChange={handleCodeChange}
            onLanguageChange={handleLanguageChange}
          />
          <button 
            className="execute-btn"
            onClick={handleExecuteCode}
          >
            ▶ Execute Code
          </button>
        </div>

        <Console output={consoleOutput} />
      </div>
    </div>
  )
}
