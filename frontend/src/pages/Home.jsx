import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import '../styles/Home.css'

export default function Home() {
  const [sessionId, setSessionId] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const createSession = async () => {
    try {
      setLoading(true)
      const response = await axios.post('/api/session')
      navigate(`/session/${response.data.sessionId}`)
    } catch (error) {
      console.error('Error creating session:', error)
      alert('Failed to create session')
    } finally {
      setLoading(false)
    }
  }

  const joinSession = () => {
    if (sessionId.trim()) {
      navigate(`/session/${sessionId}`)
    } else {
      alert('Please enter a session ID')
    }
  }

  return (
    <div className="home-container">
      <div className="home-content">
        <h1>Online Coding Interview Platform</h1>
        <p>Collaborate in real-time on coding problems</p>

        <div className="action-buttons">
          <button 
            className="btn btn-primary"
            onClick={createSession}
            disabled={loading}
          >
            {loading ? 'Creating...' : 'Create New Session'}
          </button>
        </div>

        <div className="divider">or</div>

        <div className="join-section">
          <input
            type="text"
            placeholder="Enter session ID to join"
            value={sessionId}
            onChange={(e) => setSessionId(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && joinSession()}
          />
          <button 
            className="btn btn-secondary"
            onClick={joinSession}
          >
            Join Session
          </button>
        </div>

        <div className="features">
          <h2>Features</h2>
          <ul>
            <li>✓ Real-time code collaboration</li>
            <li>✓ Syntax highlighting for multiple languages</li>
            <li>✓ Live user presence</li>
            <li>✓ Code execution sandbox</li>
            <li>✓ Easy session sharing</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
