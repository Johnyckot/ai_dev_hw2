import { executePython } from '../executors/pythonExecutor.js';

console.log('Testing Python executor on Windows...\n');

// Test 1: Simple print
console.log('Test 1: Simple print');
executePython('print("Hello from Python!")', 5000).then(result => {
  console.log('Result:', JSON.stringify(result, null, 2));
  console.log('');
  
  // Test 2: Math
  console.log('Test 2: Math');
  return executePython('print(2 + 2)', 5000);
}).then(result => {
  console.log('Result:', JSON.stringify(result, null, 2));
  console.log('');
  
  // Test 3: Loop
  console.log('Test 3: Loop');
  return executePython(`for i in range(3):
    print(i)`, 5000);
}).then(result => {
  console.log('Result:', JSON.stringify(result, null, 2));
}).catch(err => {
  console.error('Error:', err);
});
