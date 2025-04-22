// 간단한 HTTP 서버를 생성하여 데모 파일을 제공합니다.
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = 3000;

const server = http.createServer((req, res) => {
  console.log(`Request for ${req.url}`);
  
  // 루트 경로로 접근하면 데모 페이지 제공
  if (req.url === '/' || req.url === '/index.html') {
    const filePath = path.join(__dirname, 'public-demo.html');
    fs.readFile(filePath, (err, content) => {
      if (err) {
        res.writeHead(500);
        res.end(`Error loading the demo file: ${err.message}`);
        return;
      }
      
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(content, 'utf-8');
    });
  } else {
    // 404 응답
    res.writeHead(404);
    res.end('Page not found');
  }
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}/`);
  console.log(`Please open your browser and navigate to http://localhost:${PORT}/`);
});