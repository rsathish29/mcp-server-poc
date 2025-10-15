#!/usr/bin/env node

/**
 * MCP Server with SSE Transport
 * 
 * This server provides the same MCP tools but accessible via HTTP/SSE
 * Perfect for web applications and browser-based clients.
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { readFile, writeFile, readdir, stat } from 'fs/promises';
import { join } from 'path';
import { createServer } from 'http';
import { parse } from 'url';

class SSEMCPServer {
  constructor() {
    this.server = new Server(
      {
        name: 'sse-mcp-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.activeConnections = new Map(); // Track active SSE connections
    this.setupToolHandlers();
    this.setupErrorHandling();
  }

  setupToolHandlers() {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: 'calculator',
            description: 'Perform basic arithmetic calculations',
            inputSchema: {
              type: 'object',
              properties: {
                expression: {
                  type: 'string',
                  description: 'Mathematical expression to evaluate (e.g., "2 + 3 * 4")',
                },
              },
              required: ['expression'],
            },
          },
          {
            name: 'read_file',
            description: 'Read the contents of a file',
            inputSchema: {
              type: 'object',
              properties: {
                path: {
                  type: 'string',
                  description: 'Path to the file to read',
                },
              },
              required: ['path'],
            },
          },
          {
            name: 'write_file',
            description: 'Write content to a file',
            inputSchema: {
              type: 'object',
              properties: {
                path: {
                  type: 'string',
                  description: 'Path to the file to write',
                },
                content: {
                  type: 'string',
                  description: 'Content to write to the file',
                },
              },
              required: ['path', 'content'],
            },
          },
          {
            name: 'list_directory',
            description: 'List files and directories in a given path',
            inputSchema: {
              type: 'object',
              properties: {
                path: {
                  type: 'string',
                  description: 'Path to the directory to list',
                },
              },
              required: ['path'],
            },
          },
          {
            name: 'get_file_info',
            description: 'Get information about a file or directory',
            inputSchema: {
              type: 'object',
              properties: {
                path: {
                  type: 'string',
                  description: 'Path to the file or directory',
                },
              },
              required: ['path'],
            },
          },
        ],
      };
    });

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case 'calculator':
            return await this.handleCalculator(args);
          case 'read_file':
            return await this.handleReadFile(args);
          case 'write_file':
            return await this.handleWriteFile(args);
          case 'list_directory':
            return await this.handleListDirectory(args);
          case 'get_file_info':
            return await this.handleGetFileInfo(args);
          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `Error: ${error.message}`,
            },
          ],
        };
      }
    });
  }

  async handleCalculator(args) {
    const { expression } = args;
    
    // Simple and safe evaluation of mathematical expressions
    const sanitizedExpression = expression.replace(/[^0-9+\-*/().\s]/g, '');
    
    if (sanitizedExpression !== expression) {
      throw new Error('Invalid characters in expression. Only numbers and basic operators (+, -, *, /, parentheses) are allowed.');
    }

    try {
      const result = Function(`"use strict"; return (${sanitizedExpression})`)();
      
      return {
        content: [
          {
            type: 'text',
            text: `${expression} = ${result}`,
          },
        ],
      };
    } catch (error) {
      throw new Error(`Invalid mathematical expression: ${error.message}`);
    }
  }

  async handleReadFile(args) {
    const { path } = args;
    const content = await readFile(path, 'utf-8');
    
    return {
      content: [
        {
          type: 'text',
          text: `File: ${path}\n\n${content}`,
        },
      ],
    };
  }

  async handleWriteFile(args) {
    const { path, content } = args;
    await writeFile(path, content, 'utf-8');
    
    return {
      content: [
        {
          type: 'text',
          text: `Successfully wrote ${content.length} characters to ${path}`,
        },
      ],
    };
  }

  async handleListDirectory(args) {
    const { path } = args;
    const items = await readdir(path);
    
    const itemDetails = await Promise.all(
      items.map(async (item) => {
        const itemPath = join(path, item);
        const stats = await stat(itemPath);
        return {
          name: item,
          type: stats.isDirectory() ? 'directory' : 'file',
          size: stats.isFile() ? stats.size : null,
        };
      })
    );

    const formattedList = itemDetails
      .map(item => `${item.type === 'directory' ? '📁' : '📄'} ${item.name}${item.size ? ` (${item.size} bytes)` : ''}`)
      .join('\n');

    return {
      content: [
        {
          type: 'text',
          text: `Directory: ${path}\n\n${formattedList}`,
        },
      ],
    };
  }

  async handleGetFileInfo(args) {
    const { path } = args;
    const stats = await stat(path);
    
    const info = {
      path,
      type: stats.isDirectory() ? 'directory' : 'file',
      size: stats.size,
      created: stats.birthtime,
      modified: stats.mtime,
      permissions: stats.mode.toString(8),
    };

    return {
      content: [
        {
          type: 'text',
          text: `File Information:\n${JSON.stringify(info, null, 2)}`,
        },
      ],
    };
  }

  setupErrorHandling() {
    this.server.onerror = (error) => {
      console.error('[MCP Error]', error);
    };

    process.on('SIGINT', async () => {
      await this.server.close();
      process.exit(0);
    });
  }

  async handleListTools() {
    return {
      tools: [
        {
          name: 'calculator',
          description: 'Perform basic arithmetic calculations',
          inputSchema: {
            type: 'object',
            properties: {
              expression: {
                type: 'string',
                description: 'Mathematical expression to evaluate (e.g., "2 + 3 * 4")',
              },
            },
            required: ['expression'],
          },
        },
        {
          name: 'read_file',
          description: 'Read the contents of a file',
          inputSchema: {
            type: 'object',
            properties: {
              path: {
                type: 'string',
                description: 'Path to the file to read',
              },
            },
            required: ['path'],
          },
        },
        {
          name: 'write_file',
          description: 'Write content to a file',
          inputSchema: {
            type: 'object',
            properties: {
              path: {
                type: 'string',
                description: 'Path to the file to write',
              },
              content: {
                type: 'string',
                description: 'Content to write to the file',
              },
            },
            required: ['path', 'content'],
          },
        },
        {
          name: 'list_directory',
          description: 'List files and directories in a given path',
          inputSchema: {
            type: 'object',
            properties: {
              path: {
                type: 'string',
                description: 'Path to the directory to list',
              },
            },
            required: ['path'],
          },
        },
        {
          name: 'get_file_info',
          description: 'Get information about a file or directory',
          inputSchema: {
            type: 'object',
            properties: {
              path: {
                type: 'string',
                description: 'Path to the file or directory',
              },
            },
            required: ['path'],
          },
        },
      ],
    };
  }

  async handleToolCall(name, args) {
    try {
      switch (name) {
        case 'calculator':
          return await this.handleCalculator(args);
        case 'read_file':
          return await this.handleReadFile(args);
        case 'write_file':
          return await this.handleWriteFile(args);
        case 'list_directory':
          return await this.handleListDirectory(args);
        case 'get_file_info':
          return await this.handleGetFileInfo(args);
        default:
          throw new Error(`Unknown tool: ${name}`);
      }
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Error: ${error.message}`,
          },
        ],
      };
    }
  }

  setupSSEConnection(req, res) {
    console.log('Setting up SSE connection...');
    
    // Set SSE headers
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control',
      'X-Accel-Buffering': 'no' // Disable nginx buffering
    });

    // Generate unique connection ID
    const connectionId = `conn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Store connection
    this.activeConnections.set(connectionId, res);
    
    console.log(`SSE connection established: ${connectionId}`);
    console.log(`Active connections: ${this.activeConnections.size}`);
    
    // Send initial connection event
    this.sendSSEEvent(res, 'connection', { 
      message: 'SSE connection established',
      connectionId: connectionId,
      timestamp: new Date().toISOString()
    });

    // Send periodic heartbeat
    const heartbeat = setInterval(() => {
      if (!res.writableEnded) {
        this.sendSSEEvent(res, 'heartbeat', { 
          timestamp: new Date().toISOString() 
        });
        console.log(`Heartbeat sent to ${connectionId}`);
      } else {
        clearInterval(heartbeat);
      }
    }, 5000); // Every 5 seconds

    // Handle connection close
    req.on('close', () => {
      console.log(`SSE connection ${connectionId} closed`);
      this.activeConnections.delete(connectionId);
      clearInterval(heartbeat);
    });

    req.on('error', (error) => {
      console.log(`SSE connection ${connectionId} error:`, error);
      this.activeConnections.delete(connectionId);
      clearInterval(heartbeat);
    });
  }

  sendSSEEvent(res, eventType, data) {
    if (res.writableEnded) {
      console.log(`Cannot send event ${eventType} - connection closed`);
      return;
    }
    
    const eventData = {
      type: eventType,
      data: data,
      timestamp: new Date().toISOString()
    };
    
    const eventString = `data: ${JSON.stringify(eventData)}\n\n`;
    console.log(`Sending SSE event: ${eventType}`, eventData);
    
    try {
      res.write(eventString);
    } catch (error) {
      console.error(`Error sending SSE event ${eventType}:`, error);
    }
  }

  broadcastEvent(eventType, data) {
    console.log(`Broadcasting event: ${eventType} to ${this.activeConnections.size} connections`);
    
    const eventData = {
      type: eventType,
      data: data,
      timestamp: new Date().toISOString()
    };
    
    this.activeConnections.forEach((res, connectionId) => {
      if (!res.writableEnded) {
        try {
          res.write(`data: ${JSON.stringify(eventData)}\n\n`);
          console.log(`Event ${eventType} sent to ${connectionId}`);
        } catch (error) {
          console.error(`Error sending event ${eventType} to ${connectionId}:`, error);
        }
      } else {
        console.log(`Connection ${connectionId} is closed, removing from active connections`);
        this.activeConnections.delete(connectionId);
      }
    });
  }

  async run() {
    const httpServer = createServer(async (req, res) => {
      const parsedUrl = parse(req.url, true);
      const pathname = parsedUrl.pathname;

      // Set CORS headers for web access
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

      if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
      }

      if (pathname === '/mcp') {
        if (req.method === 'GET') {
          // Establish SSE connection
          this.setupSSEConnection(req, res);
        } else if (req.method === 'POST') {
          // Handle POST messages by processing them directly
          let body = '';
          req.on('data', chunk => {
            body += chunk.toString();
          });
          req.on('end', async () => {
            try {
              const message = JSON.parse(body);
              console.log('Received POST message:', message);
              
              // Process the MCP request directly using our tool handlers
              let result;
              if (message.method === 'tools/list') {
                result = await this.handleListTools();
                // Broadcast tool list event
                this.broadcastEvent('tools_listed', { 
                  count: result.tools.length,
                  tools: result.tools.map(t => t.name)
                });
              } else if (message.method === 'tools/call') {
                const { name, arguments: args } = message.params;
                
                // Broadcast tool call started event
                this.broadcastEvent('tool_call_started', { 
                  tool: name, 
                  arguments: args,
                  requestId: message.id
                });
                
                result = await this.handleToolCall(name, args);
                
                // Broadcast tool call completed event
                this.broadcastEvent('tool_call_completed', { 
                  tool: name, 
                  success: !result.error,
                  requestId: message.id,
                  result: result
                });
              } else {
                result = { error: { code: -32601, message: 'Method not found' } };
              }
              
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({
                jsonrpc: '2.0',
                id: message.id,
                result: result
              }));
            } catch (error) {
              console.error('Error processing POST message:', error);
              res.writeHead(400, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ 
                jsonrpc: '2.0',
                id: message?.id || null,
                error: { code: -32603, message: error.message }
              }));
            }
          });
        }
      } else if (pathname === '/test-event') {
        // Test endpoint to trigger SSE events
        if (req.method === 'POST') {
          console.log('Test event endpoint called');
          this.broadcastEvent('test_event', { 
            message: 'Test event triggered manually',
            timestamp: new Date().toISOString()
          });
          
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ 
            status: 'success', 
            message: 'Test event broadcasted',
            connections: this.activeConnections.size
          }));
        } else {
          res.writeHead(405, { 'Content-Type': 'text/plain' });
          res.end('Method not allowed');
        }
      } else if (pathname === '/') {
        // Serve a simple HTML page for testing
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(`
<!DOCTYPE html>
<html>
<head>
    <title>MCP Server Test</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 40px; }
        .container { max-width: 800px; margin: 0 auto; }
        .tool { margin: 20px 0; padding: 15px; border: 1px solid #ddd; border-radius: 5px; }
        .result { background: #f5f5f5; padding: 10px; margin: 10px 0; border-radius: 3px; }
        button { padding: 8px 16px; margin: 5px; background: #007bff; color: white; border: none; border-radius: 3px; cursor: pointer; }
        button:hover { background: #0056b3; }
        input, textarea { width: 100%; padding: 8px; margin: 5px 0; border: 1px solid #ddd; border-radius: 3px; }
    </style>
</head>
<body>
    <div class="container">
        <h1>🚀 MCP Server with SSE Transport</h1>
        <p>This server provides MCP tools accessible via HTTP/SSE. Perfect for web applications!</p>
        
        <div class="tool">
            <h3>🧮 Calculator Tool</h3>
            <input type="text" id="calcInput" placeholder="Enter expression (e.g., 2 + 3 * 4)" value="2 + 3 * 4">
            <button onclick="testCalculator()">Calculate</button>
            <div id="calcResult" class="result"></div>
        </div>

        <div class="tool">
            <h3>📁 List Directory Tool</h3>
            <input type="text" id="listInput" placeholder="Enter directory path" value=".">
            <button onclick="testListDirectory()">List Directory</button>
            <div id="listResult" class="result"></div>
        </div>

        <div class="tool">
            <h3>📄 Read File Tool</h3>
            <input type="text" id="readInput" placeholder="Enter file path" value="package.json">
            <button onclick="testReadFile()">Read File</button>
            <div id="readResult" class="result"></div>
        </div>

        <div class="tool">
            <h3>✍️ Write File Tool</h3>
            <input type="text" id="writePath" placeholder="File path" value="test-sse.txt">
            <textarea id="writeContent" placeholder="File content">Hello from SSE MCP Server!</textarea>
            <button onclick="testWriteFile()">Write File</button>
            <div id="writeResult" class="result"></div>
        </div>

        <div class="tool">
            <h3>ℹ️ File Info Tool</h3>
            <input type="text" id="infoInput" placeholder="Enter file/directory path" value="server.js">
            <button onclick="testFileInfo()">Get File Info</button>
            <div id="infoResult" class="result"></div>
        </div>

        <div class="tool">
            <h3>📡 SSE Events</h3>
            <button onclick="connectSSE()">Connect to SSE</button>
            <button onclick="disconnectSSE()">Disconnect</button>
            <button onclick="testSSEEvent()">Test Event</button>
            <div id="sseStatus" class="result">Not connected</div>
            <div id="sseEvents" class="result" style="max-height: 200px; overflow-y: auto;"></div>
        </div>
    </div>

    <script>
        let eventSource = null;
        
        function connectSSE() {
            if (eventSource) {
                eventSource.close();
            }
            
            eventSource = new EventSource('/mcp');
            document.getElementById('sseStatus').innerHTML = 'Connecting...';
            
            eventSource.onopen = function(event) {
                document.getElementById('sseStatus').innerHTML = '✅ Connected to SSE';
                addSSEEvent('connection', 'SSE connection opened');
            };
            
            eventSource.onmessage = function(event) {
                try {
                    const data = JSON.parse(event.data);
                    addSSEEvent(data.type, data.data);
                } catch (error) {
                    addSSEEvent('error', 'Failed to parse event: ' + event.data);
                }
            };
            
            eventSource.onerror = function(event) {
                document.getElementById('sseStatus').innerHTML = '❌ SSE connection error';
                addSSEEvent('error', 'SSE connection error');
            };
        }
        
        function disconnectSSE() {
            if (eventSource) {
                eventSource.close();
                eventSource = null;
                document.getElementById('sseStatus').innerHTML = 'Disconnected';
                addSSEEvent('disconnect', 'SSE connection closed');
            }
        }
        
        function addSSEEvent(type, data) {
            const eventsDiv = document.getElementById('sseEvents');
            const timestamp = new Date().toLocaleTimeString();
            const eventDiv = document.createElement('div');
            eventDiv.innerHTML = \`<strong>[\${timestamp}]</strong> <span style="color: #007bff;">\${type}</span>: \${JSON.stringify(data, null, 2)}\`;
            eventDiv.style.marginBottom = '5px';
            eventDiv.style.padding = '5px';
            eventDiv.style.backgroundColor = '#f8f9fa';
            eventDiv.style.borderRadius = '3px';
            eventsDiv.insertBefore(eventDiv, eventsDiv.firstChild);
            
            // Keep only last 20 events
            while (eventsDiv.children.length > 20) {
                eventsDiv.removeChild(eventsDiv.lastChild);
            }
        }
        
        function testSSEEvent() {
            fetch('/test-event', { method: 'POST' })
                .then(response => response.json())
                .then(data => {
                    console.log('Test event response:', data);
                    addSSEEvent('test_response', data);
                })
                .catch(error => {
                    console.error('Test event error:', error);
                    addSSEEvent('test_error', error.message);
                });
        }
        
        async function testCalculator() {
            const expression = document.getElementById('calcInput').value;
            const result = await callTool('calculator', { expression });
            document.getElementById('calcResult').innerHTML = result;
        }

        async function testListDirectory() {
            const path = document.getElementById('listInput').value;
            const result = await callTool('list_directory', { path });
            document.getElementById('listResult').innerHTML = result;
        }

        async function testReadFile() {
            const path = document.getElementById('readInput').value;
            const result = await callTool('read_file', { path });
            document.getElementById('readResult').innerHTML = result;
        }

        async function testWriteFile() {
            const path = document.getElementById('writePath').value;
            const content = document.getElementById('writeContent').value;
            const result = await callTool('write_file', { path, content });
            document.getElementById('writeResult').innerHTML = result;
        }

        async function testFileInfo() {
            const path = document.getElementById('infoInput').value;
            const result = await callTool('get_file_info', { path });
            document.getElementById('infoResult').innerHTML = result;
        }

        async function callTool(toolName, args) {
            try {
                const response = await fetch('/mcp', {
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
                    return \`❌ Error: \${result.error.message}\`;
                }
                
                if (result.result && result.result.content && result.result.content[0]) {
                    return \`✅ \${result.result.content[0].text}\`;
                }
                
                return \`✅ \${JSON.stringify(result.result, null, 2)}\`;
            } catch (error) {
                return \`❌ Error: \${error.message}\`;
            }
        }
    </script>
</body>
</html>
        `);
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
      }
    });

    const PORT = process.env.PORT || 3000;
    httpServer.listen(PORT, () => {
      console.log(`🌐 SSE MCP Server running on http://localhost:${PORT}`);
      console.log(`📱 Open http://localhost:${PORT} in your browser to test the tools!`);
    });
  }
}

// Start the server
const server = new SSEMCPServer();
server.run().catch(console.error);
