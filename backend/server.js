import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import swaggerUi from 'swagger-ui-express'
import jsYaml from 'js-yaml'
import { executePython } from './executors/pythonExecutor.js'

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;

// Set up paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.join(__dirname, '..', 'frontend', 'dist');

// Store active sessions
const sessions = new Map();

// GET /api/session/:id - Get session details
app.get('/api/session/:id', (req, res) => {
  const session = sessions.get(req.params.id);
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }
  res.json({
    id: session.id,
    code: session.code,
    language: session.language,
    users: session.users.length
  });
});

// Root route - friendly info
app.get('/', (req, res) => {
  res.send(`
    <h1>Online Coding Interview - Backend</h1>
    <p>This server exposes a Socket.io endpoint and REST API for the coding interview app.</p>
    <ul>
      <li>Frontend (if running): <a href="http://localhost:5173">http://localhost:5173</a></li>
      <li>Create session (POST): <code>/api/session</code></li>
      <li>Get session (GET): <code>/api/session/:id</code></li>
      <li>Health check (GET): <code>/health</code></li>
    </ul>
  `)
});

// Health endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// POST /api/session - Create new session
app.post('/api/session', (req, res) => {
  const sessionId = uuidv4();
  sessions.set(sessionId, {
    id: sessionId,
    code: '',
    language: 'javascript',
    users: [],
    createdAt: new Date()
  });
  res.json({ sessionId });
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('New user connected:', socket.id);

  // Join session
  socket.on('join-session', (sessionId) => {
    console.log(`[join-session] Socket ${socket.id} joining session ${sessionId}`);
    const session = sessions.get(sessionId);
    if (!session) {
      console.log(`[join-session] Session ${sessionId} not found, creating it`);
      sessions.set(sessionId, {
        id: sessionId,
        code: '',
        language: 'javascript',
        users: [],
        createdAt: new Date()
      });
    }

    const updatedSession = sessions.get(sessionId);
    socket.join(sessionId);
    updatedSession.users.push(socket.id);
    console.log(`[join-session] Socket joined room. Room now has ${updatedSession.users.length} users`);

    // Send current code to the new user
    socket.emit('load-code', {
      code: updatedSession.code,
      language: updatedSession.language
    });

    // Notify other users
    io.to(sessionId).emit('user-joined', {
      userId: socket.id,
      userCount: updatedSession.users.length
    });
  });

  // Code update
  socket.on('code-update', (data) => {
    const { sessionId, code, language } = data;
    const session = sessions.get(sessionId);
    if (session) {
      session.code = code;
      if (language) session.language = language;
      socket.to(sessionId).emit('code-updated', { code, language });
    }
  });

  // Execute code
  socket.on('execute-code', async (data) => {
    const { sessionId, code, language } = data;
    console.log(`[execute-code] Language: ${language}, SessionID: ${sessionId}`);
    
    // Notify all users in the session that execution started
    io.to(sessionId).emit('code-execution', {
      status: 'pending',
      timestamp: new Date(),
      language,
      code
    });

    // Handle different languages
    if (language === 'python') {
      console.log('[execute-code] Executing Python code...');
      try {
        const result = await executePython(code, 10000);
        console.log('[execute-code] Python execution result:', result);
        console.log(`[execute-code] Broadcasting to room: ${sessionId}`);
        // Emit to the entire room
        io.to(sessionId).emit('code-execution-result', {
          result,
          timestamp: new Date()
        });
        // Also emit back to the sender in case they're not properly in the room
        socket.emit('code-execution-result', {
          result,
          timestamp: new Date()
        });
        console.log('[execute-code] Broadcast and direct emit completed');
      } catch (err) {
        console.error('[execute-code] Python execution error:', err);
        const errorResult = {
          result: {
            success: false,
            error: err.message
          },
          timestamp: new Date()
        };
        io.to(sessionId).emit('code-execution-result', errorResult);
        socket.emit('code-execution-result', errorResult);
      }
    } else {
      console.log(`[execute-code] Language '${language}' handled client-side`);
    }
    // JavaScript/TypeScript execution is handled client-side
    // The client will emit 'code-execution-result' after running in sandbox
  });

  // Receive execution results from clients and broadcast to session
  socket.on('code-execution-result', (data) => {
    const { sessionId, result } = data;
    io.to(sessionId).emit('code-execution-result', {
      result,
      timestamp: new Date()
    });
  });

  // Disconnect
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    // Remove user from all sessions
    sessions.forEach((session, sessionId) => {
      const userIndex = session.users.indexOf(socket.id);
      if (userIndex !== -1) {
        session.users.splice(userIndex, 1);
        io.to(sessionId).emit('user-left', {
          userId: socket.id,
          userCount: session.users.length
        });
      }
    });
  });
});

// === Serve OpenAPI spec and Swagger UI (BEFORE SPA fallback) ===
const openapiPath = path.join(__dirname, 'openapi.yaml')
if (fs.existsSync(openapiPath)) {
  const specYaml = fs.readFileSync(openapiPath, 'utf8')
  const spec = jsYaml.load(specYaml)
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(spec))
  app.get('/openapi.yaml', (req, res) => res.type('yaml').send(specYaml))
  app.get('/openapi.json', (req, res) => res.json(spec))
} else {
  app.get('/docs', (req, res) => res.status(404).send('OpenAPI spec not found'))
}

// === Serve frontend static files AFTER all API routes ===
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  // SPA fallback: redirect unmatched routes to index.html (but not API routes)
  app.get('*', (req, res) => {
    const accept = req.headers.accept || '';
    if (accept.includes('text/html')) {
      res.sendFile(path.join(distPath, 'index.html'));
    } else {
      res.status(404).json({ error: 'Not found' });
    }
  });
}

httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
