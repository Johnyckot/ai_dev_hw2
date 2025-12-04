import { io } from 'socket.io-client';

console.log('Starting Python execution integration test...\n');

const sessionId = 'test-session-' + Date.now();

// Create two clients
const client1 = io('http://localhost:3001', {
  reconnection: true,
  reconnectionDelay: 100,
  reconnectionDelayMax: 500,
  extraHeaders: {
    'origin': 'http://localhost:5173'
  }
});

const client2 = io('http://localhost:3001', {
  reconnection: true,
  reconnectionDelay: 100,
  reconnectionDelayMax: 500,
  extraHeaders: {
    'origin': 'http://localhost:5173'
  }
});

let client1Connected = false;
let client2Connected = false;

client1.on('connect', () => {
  console.log('[Client1] Connected:', client1.id);
  client1Connected = true;
  client1.emit('join-session', sessionId);
  checkIfBothConnected();
});

client2.on('connect', () => {
  console.log('[Client2] Connected:', client2.id);
  client2Connected = true;
  client2.emit('join-session', sessionId);
  checkIfBothConnected();
});

client1.on('error', (err) => {
  console.error('[Client1] Socket error:', err);
});

client2.on('error', (err) => {
  console.error('[Client2] Socket error:', err);
});

client1.on('disconnect', () => {
  console.log('[Client1] Disconnected');
});

client2.on('disconnect', () => {
  console.log('[Client2] Disconnected');
});

function checkIfBothConnected() {
  if (client1Connected && client2Connected) {
    console.log('\n✓ Both clients connected. Starting test...\n');
    
    // Listen for execution result on client2
    let resultReceived = false;
    
    client2.on('code-execution', (data) => {
      console.log('[Client2] Received code-execution event');
    });
    
    client2.on('code-execution-result', (data) => {
      console.log('[Client2] Received code-execution-result:', JSON.stringify(data, null, 2));
      resultReceived = true;
      
      setTimeout(() => {
        console.log('\n✅ TEST PASSED: Python execution result received!');
        client1.disconnect();
        client2.disconnect();
        setTimeout(() => {
          process.exit(0);
        }, 500);
      }, 300);
    });

    // Client1 sends Python code
    const pythonCode = `print("Hello from Python!")
for i in range(3):
    print(f"Number: {i}")`;
    
    console.log('[Client1] Sending Python code execution...');
    console.log('[Client1] Code:');
    console.log(pythonCode);
    console.log();
    
    client1.emit('execute-code', {
      sessionId,
      code: pythonCode,
      language: 'python'
    });
    
    // Timeout after 10 seconds
    setTimeout(() => {
      if (!resultReceived) {
        console.log('\n❌ TEST FAILED: Timeout waiting for execution result');
        process.exit(1);
      }
    }, 10000);
  }
}

// Overall timeout
setTimeout(() => {
  console.log('\n❌ TEST FAILED: Could not establish connection');
  process.exit(1);
}, 15000);
