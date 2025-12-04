let pyodideReady = false;
let pyodide = null;

/**
 * Initialize Pyodide (Python WASM runtime)
 * This is called once when the app loads
 */
export async function initializePyodide() {
  if (pyodideReady) return pyodide;
  
  try {
    console.log('[Pyodide] Initializing Python WASM runtime...');
    
    // Load Pyodide from CDN
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/pyodide/v0.23.4/full/pyodide.js';
    document.head.appendChild(script);
    
    // Wait for pyodide global to be available
    while (!window.loadPyodide) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    pyodide = await window.loadPyodide({
      indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.23.4/full/'
    });
    pyodideReady = true;
    console.log('[Pyodide] Initialization complete');
    return pyodide;
  } catch (err) {
    console.error('[Pyodide] Failed to initialize:', err);
    throw err;
  }
}

/**
 * Execute Python code in the browser using Pyodide
 * @param {string} code - Python code to execute
 * @param {number} timeout - Execution timeout in ms (default 10000ms)
 * @returns {Promise<{success: boolean, output?: string, error?: string}>}
 */
export async function executePythonInBrowser(code, timeout = 10000) {
  return new Promise(async (resolve) => {
    if (!pyodideReady || !pyodide) {
      resolve({
        success: false,
        error: 'Python WASM runtime not initialized'
      });
      return;
    }

    try {
      // Set up a timeout
      const timeoutId = setTimeout(() => {
        resolve({
          success: false,
          error: `Execution timed out (>${timeout}ms)`
        });
      }, timeout);

      // Capture output
      let output = '';
      const originalPrint = pyodide.globals.get('print');
      
      pyodide.globals.set('_captured_output', []);
      const captureOutput = pyodide.globals.get('print');
      
      // Override print to capture output
      pyodide.runPython(`
import sys
from io import StringIO

_output_buffer = StringIO()

def _capture_print(*args, **kwargs):
    print(*args, **kwargs, file=_output_buffer)

_original_print = print
print = _capture_print
`);

      // Execute the user code
      pyodide.runPython(code);
      
      // Get captured output
      output = pyodide.runPython(`_output_buffer.getvalue()`);
      
      // Restore original print
      pyodide.runPython(`print = _original_print`);
      
      clearTimeout(timeoutId);
      
      resolve({
        success: true,
        output: output || '(execution completed with no output)'
      });
    } catch (err) {
      resolve({
        success: false,
        error: err.message || String(err)
      });
    }
  });
}

/**
 * Execute JavaScript code in a sandboxed iframe
 * @param {string} code - JavaScript code to execute
 * @param {number} timeout - Execution timeout in ms (default 10000ms)
 * @returns {Promise<{success: boolean, output?: string, error?: string}>}
 */
export function executeJavaScriptInBrowser(code, timeout = 10000) {
  return new Promise((resolve) => {
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.sandbox.add('allow-scripts');
    iframe.sandbox.add('allow-same-origin');

    let finished = false;
    const logs = [];

    const listener = (event) => {
      if (event.source !== iframe.contentWindow) return;
      const data = event.data || {};
      
      if (data.type === 'log') {
        logs.push(String(data.payload));
      } else if (data.type === 'done') {
        cleanup();
        finished = true;
        const out = logs.length ? logs.join('\n') : (data.payload || '');
        resolve({
          success: true,
          output: out || '✓ Code executed successfully'
        });
      } else if (data.type === 'error') {
        cleanup();
        finished = true;
        resolve({
          success: false,
          error: data.payload || 'Error during execution'
        });
      }
    };

    function cleanup() {
      window.removeEventListener('message', listener);
      clearTimeout(kill);
      try { document.body.removeChild(iframe); } catch (e) {}
    }

    window.addEventListener('message', listener);

    const kill = setTimeout(() => {
      if (finished) return;
      cleanup();
      resolve({
        success: false,
        error: `Execution timed out (>${timeout}ms)`
      });
    }, timeout);

    // Wrap the user source in an async IIFE
    const safeSource = code.replace(/<\//g, '<\\/');
    const wrapped = `
      (function(){
        function send(type, payload){ 
          try { parent.postMessage({ type, payload }, '*'); } catch(e) { console.error('postMessage error:', e); }
        }
        ['log','info','warn','error'].forEach((fn)=>{
          const original = console[fn] || console.log;
          console[fn] = function(){ 
            try { send('log', Array.from(arguments).map(String).join(' ')); } catch(e){}
            original.apply(console, arguments); 
          }
        });
        window.onerror = function(message, src, line, col, err){ send('error', message + (err && err.stack ? '\\n' + err.stack : '')); return true; };
        (async function(){
          try {
            const result = await (async function(){\n${safeSource}\n})();
            if (result !== undefined) send('log', '=> ' + String(result));
            send('done', result === undefined ? '' : String(result));
          } catch(e) {
            const errMsg = (e && e.message ? e.message : String(e)) + (e && e.stack ? '\\n' + e.stack : '');
            send('error', errMsg);
          }
        })();
      })();
    `;

    iframe.srcdoc = `<html><body><script>${wrapped} <\/script></body></html>`;
    document.body.appendChild(iframe);
  });
}
