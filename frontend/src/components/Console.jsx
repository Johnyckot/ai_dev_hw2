import { useEffect, useRef } from 'react'
import '../styles/Console.css'

export default function Console({ output }) {
  const consoleRef = useRef(null)

  useEffect(() => {
    if (consoleRef.current) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight
    }
  }, [output])

  return (
    <div className="console-container">
      <div className="console-header">
        <h3>Output</h3>
        <span className="line-count">{output.length} lines</span>
      </div>
      <div className="console-output" ref={consoleRef}>
        {output.length === 0 ? (
          <div className="console-empty">No output yet. Execute code to see results.</div>
        ) : (
          output.map((item, index) => (
            <div key={index} className={`console-line console-${item.type}`}>
              {item.message}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
