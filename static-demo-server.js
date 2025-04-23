// A simple static file server for the demo application
import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const port = 3001;

// Serve static files from the public directory
app.use(express.static(join(__dirname, 'public')));

// Route all requests to index.html
app.get('*', (req, res) => {
  res.sendFile(join(__dirname, 'public', 'index.html'));
});

// Start the server listening on 0.0.0.0 (all network interfaces)
app.listen(port, '0.0.0.0', () => {
  console.log(`Static demo server running at http://0.0.0.0:${port}`);
  console.log(`You can access the demo through your browser`);
});