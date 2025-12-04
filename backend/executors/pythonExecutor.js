import { execFile } from 'child_process';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { v4 as uuidv4 } from 'uuid';

/**
 * Execute Python code safely with timeout and output capture
 * @param {string} code - Python code to execute
 * @param {number} timeout - Execution timeout in ms (default 10000ms)
 * @returns {Promise<{success: boolean, output?: string, error?: string}>}
 */
export function executePython(code, timeout = 10000) {
  return new Promise((resolve) => {
    // Create a temporary file to store the Python script
    const tmpDir = os.tmpdir();
    const scriptPath = path.join(tmpDir, `script_${uuidv4()}.py`);

    try {
      console.log('[pythonExecutor] Starting Python execution...');
      console.log('[pythonExecutor] Script path:', scriptPath);
      
      // Write the code to a temporary file
      fs.writeFileSync(scriptPath, code, 'utf-8');
      console.log('[pythonExecutor] Code written to file');

      // Determine Python command based on OS
      const pythonCmd = process.platform === 'win32' ? 'py' : 'python';
      console.log('[pythonExecutor] Python command:', pythonCmd);

      // Execute the Python script
      const child = execFile(pythonCmd, [scriptPath], {
        timeout,
        maxBuffer: 1024 * 1024 * 10 // 10MB buffer
      }, (error, stdout, stderr) => {
        console.log('[pythonExecutor] execFile callback called');
        console.log('[pythonExecutor] error:', error);
        console.log('[pythonExecutor] stdout:', stdout);
        console.log('[pythonExecutor] stderr:', stderr);
        
        // Clean up the temporary file
        try {
          fs.unlinkSync(scriptPath);
        } catch (e) {
          // File might already be deleted
        }

        // If there's stdout, even with an error, prioritize stdout
        if (stdout) {
          console.log('[pythonExecutor] Resolving with stdout');
          resolve({
            success: true,
            output: stdout.trim() || '(execution completed with no output)'
          });
          return;
        }

        if (error) {
          console.log('[pythonExecutor] Error detected');
          // Check if it's a timeout error
          if (error.killed) {
            resolve({
              success: false,
              error: `Execution timed out (>${timeout}ms). Process killed.`
            });
          } else if (error.code === 'ENOENT') {
            resolve({
              success: false,
              error: 'Python interpreter not found. Please ensure Python is installed and in PATH.'
            });
          } else {
            // Include stderr in error message
            const errorMsg = stderr || error.message || String(error);
            resolve({
              success: false,
              error: errorMsg.trim()
            });
          }
        } else {
          // Successful execution with no output
          resolve({
            success: true,
            output: '(execution completed with no output)'
          });
        }
      });

      // Optional: Set up data handlers for large outputs
      let output = '';
      let errorOutput = '';

      if (child.stdout) {
        child.stdout.on('data', (data) => {
          output += data.toString();
        });
      }

      if (child.stderr) {
        child.stderr.on('data', (data) => {
          errorOutput += data.toString();
        });
      }

    } catch (err) {
      // Error creating or writing the script file
      console.error('[pythonExecutor] Catch block error:', err);
      resolve({
        success: false,
        error: `Failed to execute Python: ${err.message}`
      });
    }
  });
}

/**
 * Execute JavaScript code (client-side, but kept here for symmetry)
 * Note: JavaScript execution happens in the frontend via iframe sandbox
 */
export function executeJavaScript(code, timeout = 10000) {
  // This is handled client-side in the frontend
  // This function is a placeholder for potential future server-side JS execution
  return Promise.reject(new Error('JavaScript execution is handled client-side'));
}
