# Quick Start: Python Code Execution

## Installation & Setup

### 1. Install Dependencies
```bash
npm install
npm run dev
```

This starts both backend (port 3001) and frontend (port 5173).

### 2. Prerequisites
- **Python 3.x** installed and in PATH
- Verify: `python --version`

## Using Python in the App

### Steps:
1. Open `http://localhost:5173` in browser
2. Click "Create New Session" or join existing
3. Select **python** from language dropdown
4. Write Python code:
   ```python
   print("Hello, World!")
   print(5 + 3)
   ```
5. Click **Execute Code** button
6. See output in Console panel

## Example Programs to Try

### Fibonacci
```python
def fib(n):
    if n <= 1:
        return n
    return fib(n-1) + fib(n-2)

for i in range(10):
    print(fib(i), end=" ")
```

### List Comprehension
```python
numbers = range(1, 11)
squares = [x**2 for x in numbers]
print(f"Numbers: {list(numbers)}")
print(f"Squares: {squares}")
```

### String Manipulation
```python
text = "Hello Python"
print(f"Original: {text}")
print(f"Uppercase: {text.upper()}")
print(f"Reversed: {text[::-1]}")
```

### Exception Handling
```python
try:
    x = 10 / 0
except ZeroDivisionError as e:
    print(f"Caught error: {e}")
except Exception as e:
    print(f"Unknown error: {e}")
```

## Features

✅ Real-time output in console
✅ Error messages displayed
✅ 10-second execution timeout
✅ Results broadcast to all users in session
✅ Syntax highlighting for Python code

## Performance Limits

- **Timeout:** 10 seconds
- **Output Buffer:** 10MB
- **Process Isolation:** Separate child process per execution

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Python not found" | Install Python 3.x from python.org |
| Code times out | Infinite loops killed after 10s |
| Large output truncated | Output limited to 10MB |
| No output | Check console for errors |

## Testing Python Executor

```bash
cd backend
node test/python_executor_test.js
```

## Files Overview

| File | Purpose |
|------|---------|
| `backend/executors/pythonExecutor.js` | Python execution engine |
| `backend/server.js` | Backend integration |
| `frontend/src/pages/Session.jsx` | Frontend integration |
| `PYTHON_EXECUTION.md` | Full documentation |
| `IMPLEMENTATION_SUMMARY.md` | Implementation details |

## Need Help?

- See `PYTHON_EXECUTION.md` for detailed docs
- Check `backend/executors/pythonExecutor.js` for code
- Read implementation docs in root directory
