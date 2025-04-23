// A simple Express server for hosting the standalone demo
const express = require('express');
const path = require('path');
const fs = require('fs');
const app = express();
const port = 3000;

// Serve static files
app.use(express.static(__dirname));

// Handle routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'standalone-demo.html'));
});

// Listen on all interfaces (0.0.0.0)
app.listen(port, '0.0.0.0', () => {
  console.log(`Demo server running at http://0.0.0.0:${port}`);
  console.log(`You can access it at http://localhost:${port} or through the Replit webview`);
});