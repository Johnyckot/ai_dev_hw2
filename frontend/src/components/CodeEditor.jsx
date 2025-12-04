import { useEffect, useRef } from 'react'
import hljs from 'highlight.js'
import 'highlight.js/styles/atom-one-dark.css'
import '../styles/CodeEditor.css'

const LANGUAGES = [
  'javascript',
  'python',
  'java',
  'cpp',
  'c',
  'csharp',
  'ruby',
  'go',
  'rust',
  'typescript'
]

export default function CodeEditor({ code, language, onCodeChange, onLanguageChange }) {
  const textareaRef = useRef(null)
  const preRef = useRef(null)

  useEffect(() => {
    if (preRef.current && code) {
      preRef.current.innerHTML = hljs.highlight(code, { 
        language, 
        ignoreIllegals: true 
      }).value
    }
  }, [code, language])

  const handleCodeChange = (e) => {
    onCodeChange(e.target.value)
  }

  const syncScroll = (e) => {
    if (preRef.current) {
      preRef.current.scrollTop = e.target.scrollTop
      preRef.current.scrollLeft = e.target.scrollLeft
    }
  }

  return (
    <div className="code-editor">
      <div className="editor-toolbar">
        <select 
          value={language}
          onChange={(e) => onLanguageChange(e.target.value)}
          className="language-select"
        >
          {LANGUAGES.map(lang => (
            <option key={lang} value={lang}>{lang}</option>
          ))}
        </select>
      </div>

      <div className="editor-wrapper">
        <pre className="highlight-layer" ref={preRef}>
          <code></code>
        </pre>
        <textarea
          ref={textareaRef}
          value={code}
          onChange={handleCodeChange}
          onScroll={syncScroll}
          className="code-textarea"
          spellCheck="false"
          placeholder="Write your code here..."
        />
      </div>
    </div>
  )
}
