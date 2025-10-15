#!/usr/bin/env node

/**
 * Example MCP Client
 * 
 * This script demonstrates how to interact with the MCP server
 * by sending requests and receiving responses.
 */

import { spawn } from 'child_process';
import { createInterface } from 'readline';

class MCPClient {
  constructor() {
    this.serverProcess = null;
    this.rl = null;
  }

  async start() {
    console.log('Starting MCP Server...');
    
    // Start the MCP server as a child process
    this.serverProcess = spawn('node', ['server.js'], {
      stdio: ['pipe', 'pipe', 'inherit']
    });

    // Create readline interface for user input
    this.rl = createInterface({
      input: process.stdin,
      output: process.stdout
    });

    // Handle server responses
    this.serverProcess.stdout.on('data', (data) => {
      try {
        const response = JSON.parse(data.toString());
        console.log('\n📥 Server Response:');
        console.log(JSON.stringify(response, null, 2));
        console.log('\n' + '='.repeat(50));
      } catch (error) {
        console.log('Raw server output:', data.toString());
      }
    });

    // Handle server errors
    if (this.serverProcess.stderr) {
      this.serverProcess.stderr.on('data', (data) => {
        console.error('Server error:', data.toString());
      });
    }

    // Wait a moment for server to start
    await new Promise(resolve => setTimeout(resolve, 1000));

    console.log('MCP Server started! You can now send requests.');
    console.log('Type "help" for available commands or "exit" to quit.\n');

    this.startInteractiveMode();
  }

  startInteractiveMode() {
    this.rl.setPrompt('MCP> ');
    this.rl.prompt();

    this.rl.on('line', (input) => {
      const command = input.trim().toLowerCase();
      
      if (command === 'exit' || command === 'quit') {
        this.stop();
        return;
      }
      
      if (command === 'help') {
        this.showHelp();
        this.rl.prompt();
        return;
      }

      if (command === 'list-tools') {
        this.sendRequest({
          jsonrpc: '2.0',
          id: Date.now(),
          method: 'tools/list'
        });
        return;
      }

      if (command.startsWith('calc ')) {
        const expression = command.substring(5);
        this.sendRequest({
          jsonrpc: '2.0',
          id: Date.now(),
          method: 'tools/call',
          params: {
            name: 'calculator',
            arguments: { expression }
          }
        });
        return;
      }

      if (command.startsWith('read ')) {
        const path = command.substring(5);
        this.sendRequest({
          jsonrpc: '2.0',
          id: Date.now(),
          method: 'tools/call',
          params: {
            name: 'read_file',
            arguments: { path }
          }
        });
        return;
      }

      if (command.startsWith('write ')) {
        const parts = command.substring(6).split(' ');
        if (parts.length < 2) {
          console.log('Usage: write <path> <content>');
          this.rl.prompt();
          return;
        }
        const path = parts[0];
        const content = parts.slice(1).join(' ');
        this.sendRequest({
          jsonrpc: '2.0',
          id: Date.now(),
          method: 'tools/call',
          params: {
            name: 'write_file',
            arguments: { path, content }
          }
        });
        return;
      }

      if (command.startsWith('list ')) {
        const path = command.substring(5);
        this.sendRequest({
          jsonrpc: '2.0',
          id: Date.now(),
          method: 'tools/call',
          params: {
            name: 'list_directory',
            arguments: { path }
          }
        });
        return;
      }

      if (command.startsWith('info ')) {
        const path = command.substring(5);
        this.sendRequest({
          jsonrpc: '2.0',
          id: Date.now(),
          method: 'tools/call',
          params: {
            name: 'get_file_info',
            arguments: { path }
          }
        });
        return;
      }

      console.log('Unknown command. Type "help" for available commands.');
      this.rl.prompt();
    });
  }

  sendRequest(request) {
    console.log('\n📤 Sending request:');
    console.log(JSON.stringify(request, null, 2));
    
    this.serverProcess.stdin.write(JSON.stringify(request) + '\n');
    
    // Wait for response before showing prompt again
    setTimeout(() => {
      this.rl.prompt();
    }, 1000);
  }

  showHelp() {
    console.log('\n📋 Available Commands:');
    console.log('  help                    - Show this help message');
    console.log('  list-tools             - List available tools');
    console.log('  calc <expression>       - Calculate mathematical expression');
    console.log('  read <path>            - Read file contents');
    console.log('  write <path> <content> - Write content to file');
    console.log('  list <path>            - List directory contents');
    console.log('  info <path>            - Get file/directory information');
    console.log('  exit/quit              - Exit the client');
    console.log('\n📝 Examples:');
    console.log('  calc 2 + 3 * 4');
    console.log('  read package.json');
    console.log('  write test.txt Hello World');
    console.log('  list .');
    console.log('  info server.js');
  }

  stop() {
    console.log('\n👋 Stopping MCP Client...');
    
    if (this.rl) {
      this.rl.close();
    }
    
    if (this.serverProcess) {
      this.serverProcess.kill();
    }
    
    process.exit(0);
  }
}

// Start the client
const client = new MCPClient();
client.start().catch(console.error);

