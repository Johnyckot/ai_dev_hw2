# Online Coding Interview Platform

A real-time collaborative coding platform for online interviews, built with React + Vite (frontend) and Express.js + Socket.io (backend).

## Features

- ✅ Real-time code collaboration
- ✅ Syntax highlighting for multiple programming languages
- ✅ Live user presence indicator
- ✅ Session-based access with shareable links
- ✅ Code execution sandbox (JavaScript/TypeScript in-browser)
- ✅ Python code execution (server-side)
- ✅ Interactive console output
- ✅ Responsive dark theme UI

## Project Structure

```
.
├── frontend/                 # React + Vite frontend
│   ├── src/
│   │   ├── components/      # Reusable components
│   │   ├── pages/           # Page components
│   │   ├── styles/          # CSS files
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── backend/                  # Express.js backend
│   ├── server.js            # Main server file
│   ├── package.json
│   └── .env
│
└── README.md
```

## Getting Started

### Prerequisites

- Node.js (v14+)
- npm or yarn
- Python 3.x (for Python code execution support)

### Installation (All-in-One)

From the project root:

```bash
npm install
npm run dev
```

This will start both the backend (port 3001) and frontend (port 5173) concurrently.

### Manual Setup

**Backend:**

```bash
cd backend
npm install
npm run dev
```

The backend will start on `http://localhost:3001`

**Frontend:**

```bash
cd frontend
npm install
npm run dev
```

The frontend will start on `http://localhost:5173`

## Usage

1. Open http://localhost:5173 in your browser
2. Click "Create New Session" to start a new coding session
3. Share the session ID with candidates
4. Candidates can join by entering the session ID
5. Start collaborating in real-time!

## Technology Stack

### Frontend
- React 18
- Vite
- Socket.io Client
- Highlight.js (syntax highlighting)
- Axios (HTTP client)

### Backend
- Express.js
- Socket.io (real-time communication)
- CORS
- UUID (session IDs)

## TODO

- [ ] Add user authentication
- [ ] Add cursor position tracking for multiple users
- [ ] Add chat functionality
- [ ] Implement session persistence
- [ ] Support for additional languages (Java, C++, Ruby, Go, Rust, etc.)
- [ ] Docker-based execution sandbox for production security
- [ ] Deploy to production

## License

ISC

## Tests

Run the integration test (creates a session and verifies Socket.io propagation):

```bash
cd backend
npm test
```

This runs the Node-based integration test located at `backend/test/e2e_test.js`.
