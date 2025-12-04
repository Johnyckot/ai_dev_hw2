import { executePython } from './executors/pythonExecutor.js';

console.log('Testing Python executor with Windows py command...\n');

// Test 1: Simple print
console.log('Test 1: Simple print statement');
executePython('print("Hello from Python!")').then(result => {
  console.log('Result:', JSON.stringify(result, null, 2));
});
