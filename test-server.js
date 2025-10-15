#!/usr/bin/env node

/**
 * Test Script for MCP Server
 * 
 * This script automatically tests the MCP server functionality
 * by sending various requests and displaying the responses.
 */

import { spawn } from 'child_process';

class MCPServerTester {
  constructor() {
    this.serverProcess = null;
    this.testResults = [];
  }

  async start() {
    console.log('🧪 Starting MCP Server Test Suite...\n');
    
    // Start the MCP server
    this.serverProcess = spawn('node', ['server.js'], {
      stdio: ['pipe', 'pipe', 'inherit']
    });

    // Handle server responses
    this.serverProcess.stdout.on('data', (data) => {
      try {
        const response = JSON.parse(data.toString());
        this.testResults.push({
          request: this.currentRequest,
          response: response,
          timestamp: new Date().toISOString()
        });
        console.log('✅ Received response:', JSON.stringify(response, null, 2));
      } catch (error) {
        console.log('Raw server output:', data.toString());
      }
    });

    // Wait for server to start
    await new Promise(resolve => setTimeout(resolve, 1000));

    console.log('🚀 Running test cases...\n');

    // Run test cases
    await this.runTestCases();

    // Display results
    await this.displayResults();

    // Cleanup
    this.serverProcess.kill();
  }

  async runTestCases() {
    const testCases = [
      {
        name: 'List Tools',
        request: {
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/list'
        }
      },
      {
        name: 'Calculator Test - Simple Addition',
        request: {
          jsonrpc: '2.0',
          id: 2,
          method: 'tools/call',
          params: {
            name: 'calculator',
            arguments: { expression: '2 + 3' }
          }
        }
      },
      {
        name: 'Calculator Test - Complex Expression',
        request: {
          jsonrpc: '2.0',
          id: 3,
          method: 'tools/call',
          params: {
            name: 'calculator',
            arguments: { expression: '(10 + 5) * 2 - 3' }
          }
        }
      },
      {
        name: 'Write File Test',
        request: {
          jsonrpc: '2.0',
          id: 4,
          method: 'tools/call',
          params: {
            name: 'write_file',
            arguments: { 
              path: 'test-output.txt', 
              content: 'Hello from MCP Server Test!\nThis is a test file created by the MCP server.' 
            }
          }
        }
      },
      {
        name: 'Read File Test',
        request: {
          jsonrpc: '2.0',
          id: 5,
          method: 'tools/call',
          params: {
            name: 'read_file',
            arguments: { path: 'test-output.txt' }
          }
        }
      },
      {
        name: 'List Directory Test',
        request: {
          jsonrpc: '2.0',
          id: 6,
          method: 'tools/call',
          params: {
            name: 'list_directory',
            arguments: { path: '.' }
          }
        }
      },
      {
        name: 'Get File Info Test',
        request: {
          jsonrpc: '2.0',
          id: 7,
          method: 'tools/call',
          params: {
            name: 'get_file_info',
            arguments: { path: 'package.json' }
          }
        }
      },
      {
        name: 'Calculator Test - Invalid Expression',
        request: {
          jsonrpc: '2.0',
          id: 8,
          method: 'tools/call',
          params: {
            name: 'calculator',
            arguments: { expression: '2 + + 3' }
          }
        }
      }
    ];

    for (const testCase of testCases) {
      console.log(`🔍 Testing: ${testCase.name}`);
      this.currentRequest = testCase.request;
      
      this.serverProcess.stdin.write(JSON.stringify(testCase.request) + '\n');
      
      // Wait for response
      await new Promise(resolve => setTimeout(resolve, 500));
      console.log('');
    }
  }

  async displayResults() {
    console.log('\n📊 Test Results Summary:');
    console.log('='.repeat(50));
    
    this.testResults.forEach((result, index) => {
      console.log(`\nTest ${index + 1}:`);
      console.log(`Request: ${JSON.stringify(result.request, null, 2)}`);
      console.log(`Response: ${JSON.stringify(result.response, null, 2)}`);
      console.log(`Timestamp: ${result.timestamp}`);
    });

    console.log('\n✅ Test suite completed!');
    console.log(`📈 Total tests run: ${this.testResults.length}`);
    
    // Clean up test file
    try {
      const { unlinkSync } = await import('fs');
      unlinkSync('test-output.txt');
      console.log('🧹 Cleaned up test file');
    } catch (error) {
      console.log('ℹ️  Test file cleanup skipped');
    }
  }
}

// Run the test suite
const tester = new MCPServerTester();
tester.start().catch(console.error);

