#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { readFile, writeFile, readdir, stat } from 'fs/promises';
import { join } from 'path';

class SimpleMCPServer {
  constructor() {
    this.server = new Server(
      {
        name: 'simple-mcp-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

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
    // Only allow numbers, basic operators, and parentheses
    const sanitizedExpression = expression.replace(/[^0-9+\-*/().\s]/g, '');
    
    if (sanitizedExpression !== expression) {
      throw new Error('Invalid characters in expression. Only numbers and basic operators (+, -, *, /, parentheses) are allowed.');
    }

    try {
      // Use Function constructor for safer evaluation than eval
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

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('Simple MCP Server running on stdio');
  }
}

// Start the server
const server = new SimpleMCPServer();
server.run().catch(console.error);

