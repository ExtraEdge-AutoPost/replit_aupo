import express from 'express';
import path from 'path';
import fs from 'fs';

export function setupDemoRoute(app: express.Express) {
  app.get('/download-demo', (req, res) => {
    const demoPath = path.join(process.cwd(), 'client', 'download-demo.html');
    
    if (fs.existsSync(demoPath)) {
      res.sendFile(demoPath);
    } else {
      res.status(404).send('Demo file not found');
    }
  });
}