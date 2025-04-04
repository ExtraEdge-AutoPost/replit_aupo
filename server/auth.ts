import { Express } from 'express';

// Setup auth middleware for Express
export function setupAuth(app: Express) {
  // API route to check authentication status - simplified version
  app.get('/api/auth/status', (req, res) => {
    res.json({ authenticated: false });
  });
}