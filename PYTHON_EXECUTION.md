# Python Code Execution Support

## Overview

The coding interview platform now supports **Python code execution** on the backend server. When a user writes Python code and clicks "Execute Code", the code is safely executed on the server using Node.js's `child_process` module with configurable timeouts and output capture.

## How It Works

### Architecture

```
Frontend (Session.jsx)
    ↓
User clicks "Execute Code" with Python selected
    ↓
Emits 'execute-code' event to backend
    ↓
Backend Server (server.js)
    ↓
Detects language === 'python'
    ↓
Calls executePython() from pythonExecutor.js
    ↓
Writes code to temporary file
    ↓
Executes via child_process.execFile('python', [script])
    ↓
Captures stdout/stderr
    ↓
Broadcasts result back to all session users
    ↓
Frontend displays output in Console component
```

### JavaScript vs Python Execution

| Aspect | JavaScript | Python |
|--------|-----------|--------|
| **Execution Location** | Client-side (in iframe sandbox) | Server-side (child process) |
| **Supported in Language Selector** | javascript, typescript | python |
| **Timeout** | 10 seconds (configurable) | 10 seconds (configurable) |
| **Output Capture** | console.log via postMessage | stdout captured |
| **Error Handling** | window.onerror + try/catch | stderr captured + exception handling |
| **Isolation** | iframe sandbox (basic) | Separate process (better isolation) |

## Requirements

To use Python execution:

1. **Python 3.x** must be installed and available in system PATH
2. Verify installation: `python --version` (Windows) or `python3 --version` (Linux/Mac)

## File Structure

```
backend/
├── server.js                          # Main server (updated to handle Python)
├── executors/
│   └── pythonExecutor.js              # Python execution handler
└── test/
    └── python_executor_test.js        # Python executor tests
```

## Implementation Details

### pythonExecutor.js

**Key Function:** `executePython(code, timeout = 10000)`

- **Parameters:**
  - `code` (string): Python code to execute
  - `timeout` (number): Max execution time in milliseconds (default: 10000)

- **Returns:** Promise that resolves to an object:
  ```javascript
  {
    success: boolean,
    output?: string,    // stdout if successful
    error?: string      // error message if failed
  }
  ```

- **Features:**
  - Creates temporary file with unique ID in OS temp directory
  - Executes via `child_process.execFile()` with configurable timeout
  - Captures both stdout and stderr
  - Cleans up temporary files automatically
  - Handles Python not installed error gracefully
  - Supports up to 10MB output buffer

### Backend Integration (server.js)

The `execute-code` Socket.io handler now:

1. Detects if language is 'python'
2. Calls `executePython()` asynchronously
3. Broadcasts result to entire session via `code-execution-result` event
4. Handles errors and timeouts gracefully

```javascript
socket.on('execute-code', async (data) => {
  const { sessionId, code, language } = data;
  
  if (language === 'python') {
    try {
      const result = await executePython(code, 10000);
      io.to(sessionId).emit('code-execution-result', {
        result,
        timestamp: new Date()
      });
    } catch (err) {
      // Handle error
    }
  }
});
```

### Frontend Integration (Session.jsx)

Updated to detect Python and handle execution differently:

```javascript
if (language === 'python') {
  // Python execution handled on backend
  setConsoleOutput(prev => [...prev, { 
    type: 'info', 
    message: 'Sending Python code to server for execution...' 
  }])
}
```

## Example Usage

### In the Browser

1. Open the coding interview session
2. Select **python** from the language dropdown
3. Write Python code:
   ```python
   print("Hello, World!")
   for i in range(3):
       print(f"Number: {i}")
   ```
4. Click **Execute Code**
5. Results appear in the console

### Output Examples

**Success Example:**
```
Code execution started at 10:45:23 AM
Hello, World!
Number: 0
Number: 1
Number: 2
```

**Error Example:**
```
Code execution started at 10:46:15 AM
Error: division by zero
```

**Timeout Example:**
```
Code execution started at 10:47:00 AM
Error: Execution timed out (>10000ms). Process killed.
```

## Testing Python Execution

Run the Python executor test:

```bash
cd backend
node test/python_executor_test.js
```

This runs 4 test cases:
1. Simple print statement
2. Math operations
3. For loop
4. Error handling (division by zero)

## Security Considerations

⚠️ **Current Implementation Notes:**

- **Timeout Protection:** Code that runs longer than 10 seconds is killed
- **Process Isolation:** Each execution runs in a separate child process
- **File Cleanup:** Temporary files are deleted after execution
- **Resource Limits:** 10MB output buffer max
- **No Dangerous Imports:** Python code can import any module (consider restricting in production)

⚠️ **Production Recommendations:**

1. **Sandboxing:** Use Docker containers for each execution
2. **Resource Limits:** Use cgroups to restrict CPU/memory
3. **Module Whitelist:** Restrict Python imports to safe modules only
4. **Network Access:** Block network operations from executed code
5. **File System Access:** Prevent file system access or restrict to temp directory
6. **User/Permission Model:** Run Python processes as unprivileged user

## Extending to Other Languages

To add support for other languages (Java, C++, Ruby, etc.):

1. Create a new executor: `backend/executors/[language]Executor.js`
2. Implement execution using `child_process.execFile()` or similar
3. Update `backend/server.js` to detect language and call the executor
4. Update `frontend/src/components/CodeEditor.jsx` to include language in LANGUAGES array
5. The frontend already supports syntax highlighting for most languages via highlight.js

Example structure:
```javascript
// backend/executors/javaExecutor.js
export function executeJava(code, timeout = 10000) {
  // Compile and run Java code
}
```

## Troubleshooting

### "Python interpreter not found"

**Issue:** Python is not installed or not in PATH

**Solution:**
- Install Python 3: https://www.python.org/downloads/
- Add Python to PATH:
  - **Windows:** Install with "Add Python to PATH" checked
  - **Linux/Mac:** Usually added automatically
- Verify: Run `python --version` in terminal

### Code execution hangs or times out

**Issue:** Code contains infinite loop or very slow operation

**Solution:**
- Execution automatically times out after 10 seconds
- Code is killed and error message displayed
- Increase timeout in production if needed: `executePython(code, 30000)` for 30s

### Large output not displayed

**Issue:** Output exceeds 10MB buffer

**Solution:**
- Increase buffer in pythonExecutor.js: `maxBuffer: 1024 * 1024 * 50`
- Or split output into smaller chunks

## API Reference

### Socket.io Events

**Client → Server:**
- `execute-code`: `{ sessionId, code, language }`

**Server → Clients:**
- `code-execution`: `{ status, timestamp, language, code }`
- `code-execution-result`: `{ result: { success, output?, error? }, timestamp }`

### REST Endpoints

No new REST endpoints added. Python execution is handled via Socket.io only.

## Future Improvements

- [ ] Support for command-line arguments to Python scripts
- [ ] Support for file input/output in temp directory
- [ ] Package installation (pip) support
- [ ] Code profiling and performance metrics
- [ ] Visualization of execution (step-through debugging)
