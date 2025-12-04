import { useState, useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { io } from 'socket.io-client'
import CodeEditor from '../components/CodeEditor'
import UserList from '../components/UserList'
import Console from '../components/Console'
import { initializePyodide, executePythonInBrowser, executeJavaScriptInBrowser } from '../utils/wasmExecutor'
import '../styles/Session.css'

export default function Session() {
  const { sessionId } = useParams()
  const [code, setCode] = useState('')
  const [language, setLanguage] = useState('javascript')
  const [users, setUsers] = useState(1)
  const [consoleOutput, setConsoleOutput] = useState([])
  const [pyodideReady, setPyodideReady] = useState(false)
  const socketRef = useRef(null)

  useEffect(() => {
    // Initialize Pyodide on component mount
    const initPyodide = async () => {
      try {
        await initializePyodide()
        setPyodideReady(true)
        console.log('[Session] Pyodide initialized')
      } catch (err) {
        console.error('[Session] Failed to initialize Pyodide:', err)
        setConsoleOutput(prev => [...prev, {
          type: 'error',
          message: 'Failed to initialize Python runtime: ' + err.message
        }])
      }
    }
    
    initPyodide()
  }, [])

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
      console.log('[Session] Received code-execution-result:', data);
      const { result, timestamp } = data
      if (!result) {
        console.log('[Session] No result in data');
        return
      }
      const msg = result.success 
        ? (result.output || '(no output)')
        : (result.error || 'Unknown error')
      console.log('[Session] Displaying result:', msg);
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

  const handleExecuteCode = async () => {
    if (!socketRef.current) return

    // Show that execution is starting
    setConsoleOutput(prev => [...prev, {
      type: 'info',
      message: `Executing ${language} code in browser...`
    }])

    let result;

    try {
      if (language === 'javascript' || language === 'typescript') {
        // Execute JavaScript in sandboxed iframe
        result = await executeJavaScriptInBrowser(code, 10000)
      } else if (language === 'python') {
        // Execute Python using Pyodide (WASM)
        if (!pyodideReady) {
          result = {
            success: false,
            error: 'Python runtime not ready. Please wait...'
          }
        } else {
          result = await executePythonInBrowser(code, 10000)
        }
      } else {
        result = {
          success: false,
          error: `Execution for language '${language}' is not supported yet.`
        }
      }

      // Display result locally
      const displayMsg = result.success 
        ? (result.output || '(execution completed with no output)')
        : (result.error || 'Unknown error')
      
      setConsoleOutput(prev => [...prev, {
        type: result.success ? 'execution' : 'error',
        message: displayMsg
      }])

      // Broadcast result to other clients via server
      socketRef.current.emit('code-execution-result', {
        sessionId,
        result,
        timestamp: new Date()
      })
    } catch (err) {
      const errorMsg = err.message || String(err)
      setConsoleOutput(prev => [...prev, {
        type: 'error',
        message: errorMsg
      }])
      socketRef.current.emit('code-execution-result', {
        sessionId,
        result: {
          success: false,
          error: errorMsg
        },
        timestamp: new Date()
      })
    }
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
