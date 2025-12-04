import { executePython } from '../executors/pythonExecutor.js';

console.log('Testing Python executor...\n');

// Test 1: Simple print
console.log('Test 1: Simple print statement');
const test1 = `print("Hello from Python!")`;
executePython(test1, 5000).then(result => {
  console.log('Result:', result);
  console.log('');
});

// Test 2: Math operations
console.log('Test 2: Math operations');
const test2 = `
result = 5 + 3 * 2
print(f"5 + 3 * 2 = {result}")
`;
setTimeout(() => {
  executePython(test2, 5000).then(result => {
    console.log('Result:', result);
    console.log('');
  });
}, 1000);

// Test 3: Loop
console.log('Test 3: For loop');
const test3 = `
for i in range(3):
    print(f"Iteration {i}")
`;
setTimeout(() => {
  executePython(test3, 5000).then(result => {
    console.log('Result:', result);
    console.log('');
  });
}, 2000);

// Test 4: Error handling
console.log('Test 4: Error handling');
const test4 = `
print("Before error")
x = 1 / 0
print("After error")
`;
setTimeout(() => {
  executePython(test4, 5000).then(result => {
    console.log('Result:', result);
    console.log('');
  });
}, 3000);
