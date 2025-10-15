# 🌐 MCP Server with SSE Transport

This demonstrates how to use **Server-Sent Events (SSE)** transport with the MCP server, making it accessible via HTTP for web applications and browsers.

## 🚀 **What is SSE Transport?**

**SSE = Server-Sent Events**
- **Bidirectional communication** over HTTP
- **Server → Client**: Real-time updates via SSE
- **Client → Server**: Messages via HTTP POST
- **Perfect for**: Web applications, browsers, real-time apps

## 📁 **Files Overview**

```
mcp-server-poc/
├── sse-server.js          # SSE MCP server (HTTP-based)
├── sse-client.js          # SSE MCP client (HTTP-based)
├── server.js              # Original stdio server
└── package.json           # Updated with SSE scripts
```

## 🛠️ **How SSE Transport Works**

### **1. Server-Side (sse-server.js):**
```javascript
// Creates HTTP server
const httpServer = createServer(async (req, res) => {
  if (req.url === '/mcp') {
    if (req.method === 'GET') {
      // Establish SSE connection
      const transport = new SSEServerTransport('/mcp', res);
      await server.connect(transport);
    } else if (req.method === 'POST') {
      // Handle POST messages from client
      // Process MCP requests
    }
  }
});
```

### **2. Client-Side (sse-client.js):**
```javascript
// Send requests via HTTP POST
const response = await fetch('http://localhost:3000/mcp', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    jsonrpc: '2.0',
    method: 'tools/call',
    params: { name: 'calculator', arguments: { expression: '2+3' } }
  })
});
```

## 🚀 **Quick Start**

### **1. Install Dependencies:**
```bash
npm install
```

### **2. Start SSE Server:**
```bash
npm run sse
```
Server runs on: `http://localhost:3000`

### **3. Test in Browser:**
Open: `http://localhost:3000`
- Interactive web interface
- Test all MCP tools
- Real-time communication

### **4. Test with Client:**
```bash
# Run all tests
npm run sse-test

# Individual commands
npm run sse-client calc "2 + 3 * 4"
npm run sse-client read package.json
npm run sse-client write test.txt "Hello World"
```

## 🔧 **Available Tools (Same as stdio version)**

1. **Calculator**: `calc "2 + 3 * 4"`
2. **Read File**: `read package.json`
3. **Write File**: `write test.txt "Hello World"`
4. **List Directory**: `list-dir .`
5. **File Info**: `info server.js`

## 🌐 **Web Interface Features**

The SSE server includes a built-in web interface at `http://localhost:3000`:

- **🧮 Calculator Tool**: Test mathematical expressions
- **📁 Directory Listing**: Browse file system
- **📄 File Reading**: Read file contents
- **✍️ File Writing**: Create and edit files
- **ℹ️ File Information**: Get detailed file stats

## 🔄 **SSE vs Stdio Transport**

| Feature | Stdio Transport | SSE Transport |
|---------|-----------------|---------------|
| **Communication** | stdin/stdout | HTTP + SSE |
| **Use Case** | CLI, Desktop | Web Apps, Browsers |
| **Setup** | Simple | HTTP server required |
| **Access** | Local only | Web accessible |
| **Real-time** | Yes | Yes |
| **Browser Support** | No | Yes |

## 🎯 **When to Use SSE Transport**

### **✅ Perfect for:**
- Web applications
- Browser-based clients
- Real-time dashboards
- Cross-platform access
- Remote MCP servers

### **❌ Not ideal for:**
- Simple CLI tools
- Desktop applications
- Local-only usage
- Minimal setup requirements

## 🔍 **SSE Transport Architecture**

```
Browser/Client          HTTP Server          MCP Server
     │                      │                     │
     │─── POST /mcp ───────►│                     │
     │                      │─── MCP Request ────►│
     │                      │                     │
     │◄─── SSE Stream ──────│◄─── MCP Response ───│
     │                      │                     │
```

## 🚀 **Advanced Usage**

### **Custom SSE Endpoint:**
```javascript
// Change the endpoint
const transport = new SSEServerTransport('/custom-mcp', res);
```

### **CORS Configuration:**
```javascript
// The server includes CORS headers for web access
res.setHeader('Access-Control-Allow-Origin', '*');
res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
```

### **Session Management:**
```javascript
// Each SSE connection gets a unique session ID
const sessionId = transport.sessionId;
```

## 🔧 **Development Tips**

### **1. Debugging:**
```bash
# Start server with debug logs
DEBUG=mcp* npm run sse
```

### **2. Custom Port:**
```bash
# Set custom port
PORT=8080 npm run sse
```

### **3. HTTPS Support:**
```javascript
// For production, use HTTPS
const https = require('https');
const server = https.createServer(options, handler);
```

## 🎯 **Real-World Examples**

### **1. Web Dashboard:**
```javascript
// Integrate with React/Vue/Angular
const response = await fetch('/mcp', {
  method: 'POST',
  body: JSON.stringify({
    method: 'tools/call',
    params: { name: 'calculator', arguments: { expression: '2+3' } }
  })
});
```

### **2. Mobile App:**
```javascript
// Use in mobile apps (React Native, etc.)
const mcpClient = new SSEMCPClient('https://your-server.com');
const result = await mcpClient.callTool('calculator', { expression: '2+3' });
```

### **3. API Integration:**
```javascript
// Use as a microservice
app.post('/api/calculate', async (req, res) => {
  const result = await mcpClient.callTool('calculator', req.body);
  res.json(result);
});
```

## 🚀 **Next Steps**

1. **Deploy to Cloud**: Use services like Heroku, Vercel, or AWS
2. **Add Authentication**: Implement user authentication
3. **Scale**: Use load balancers for multiple instances
4. **Monitor**: Add logging and monitoring
5. **Secure**: Implement HTTPS and security measures

## 🔗 **Related Files**

- `server.js` - Original stdio transport
- `sse-server.js` - SSE transport implementation
- `sse-client.js` - SSE client implementation
- `package.json` - Updated with SSE scripts

The SSE transport makes your MCP server accessible to web applications and provides a foundation for building web-based MCP clients!
