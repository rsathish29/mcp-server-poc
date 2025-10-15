#!/usr/bin/env node

/**
 * SSE MCP Client
 * 
 * This client connects to the SSE MCP server and demonstrates
 * how to use the tools via HTTP/SSE transport.
 */

import fetch from 'node-fetch';

class SSEMCPClient {
  constructor(baseUrl = 'http://localhost:3000') {
    this.baseUrl = baseUrl;
  }

  async callTool(toolName, args) {
    try {
      console.log(`🔧 Calling tool: ${toolName} with args:`, args);
      
      const response = await fetch(`${this.baseUrl}/mcp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: Date.now(),
          method: 'tools/call',
          params: {
            name: toolName,
            arguments: args
          }
        })
      });

      const result = await response.json();
      
      if (result.error) {
        console.log(`❌ Error: ${result.error.message}`);
        return result.error;
      }
      
      if (result.result && result.result.content && result.result.content[0]) {
        console.log(`✅ Result: ${result.result.content[0].text}`);
        return result.result.content[0].text;
      }
      
      console.log(`✅ Result: ${JSON.stringify(result.result, null, 2)}`);
      return result.result;
    } catch (error) {
      console.log(`❌ Error: ${error.message}`);
      return error;
    }
  }

  async listTools() {
    try {
      console.log('📋 Listing available tools...');
      
      const response = await fetch(`${this.baseUrl}/mcp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: Date.now(),
          method: 'tools/list'
        })
      });

      const result = await response.json();
      
      if (result.result && result.result.tools) {
        console.log('Available tools:');
        result.result.tools.forEach(tool => {
          console.log(`  • ${tool.name}: ${tool.description}`);
        });
        return result.result.tools;
      }
      
      console.log('Result:', JSON.stringify(result, null, 2));
      return result;
    } catch (error) {
      console.log(`❌ Error: ${error.message}`);
      return error;
    }
  }

  async runTests() {
    console.log('🧪 Running SSE MCP Client Tests...\n');
    
    // Test 1: List tools
    console.log('Test 1: List available tools');
    await this.listTools();
    console.log('\n' + '='.repeat(50) + '\n');
    
    // Test 2: Calculator
    console.log('Test 2: Calculator tool');
    await this.callTool('calculator', { expression: '2 + 3 * 4' });
    console.log('\n' + '='.repeat(50) + '\n');
    
    // Test 3: List directory
    console.log('Test 3: List directory');
    await this.callTool('list_directory', { path: '.' });
    console.log('\n' + '='.repeat(50) + '\n');
    
    // Test 4: Read file
    console.log('Test 4: Read file');
    await this.callTool('read_file', { path: 'package.json' });
    console.log('\n' + '='.repeat(50) + '\n');
    
    // Test 5: Write file
    console.log('Test 5: Write file');
    await this.callTool('write_file', { 
      path: 'sse-test.txt', 
      content: 'Hello from SSE MCP Client!\nThis file was created via HTTP/SSE transport.' 
    });
    console.log('\n' + '='.repeat(50) + '\n');
    
    // Test 6: Get file info
    console.log('Test 6: Get file info');
    await this.callTool('get_file_info', { path: 'server.js' });
    console.log('\n' + '='.repeat(50) + '\n');
    
    console.log('✅ All tests completed!');
  }
}

// Parse command line arguments
const args = process.argv.slice(2);

if (args.length === 0) {
  console.log(`
🌐 SSE MCP Client

Usage:
  node sse-client.js [command] [arguments...]

Commands:
  test                    - Run all tests
  list                    - List available tools
  calc <expression>       - Calculate mathematical expression
  read <path>            - Read file contents
  write <path> <content>  - Write content to file
  list-dir <path>        - List directory contents
  info <path>            - Get file/directory info

Examples:
  node sse-client.js test
  node sse-client.js calc "2 + 3 * 4"
  node sse-client.js read package.json
  node sse-client.js write test.txt "Hello World"
  node sse-client.js list-dir .
  node sse-client.js info server.js
`);
  process.exit(0);
}

const client = new SSEMCPClient();
const command = args[0];

if (command === 'test') {
  client.runTests();
} else if (command === 'list') {
  client.listTools();
} else if (command === 'calc') {
  const expression = args.slice(1).join(' ');
  client.callTool('calculator', { expression });
} else if (command === 'read') {
  const path = args[1];
  client.callTool('read_file', { path });
} else if (command === 'write') {
  const path = args[1];
  const content = args.slice(2).join(' ');
  client.callTool('write_file', { path, content });
} else if (command === 'list-dir') {
  const path = args[1];
  client.callTool('list_directory', { path });
} else if (command === 'info') {
  const path = args[1];
  client.callTool('get_file_info', { path });
} else {
  console.log(`❌ Unknown command: ${command}`);
  console.log('Run "node sse-client.js" to see available commands.');
  process.exit(1);
}
