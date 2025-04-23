// Simple demo server for testing
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create a simple HTTP server
const server = http.createServer((req, res) => {
  console.log(`Request received: ${req.url}`);
  
  // Serve the demo HTML file for any route
  const filePath = path.join(__dirname, 'client', 'download-demo.html');
  
  fs.readFile(filePath, (err, content) => {
    if (err) {
      console.error('Error reading file:', err);
      res.writeHead(500);
      res.end('Error loading demo file');
      return;
    }
    
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(content);
  });
});

// Listen on all interfaces (0.0.0.0) and port 3000
const PORT = 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Demo server running at http://0.0.0.0:${PORT}/`);
  console.log('You can access this demo from any device on your network');
});