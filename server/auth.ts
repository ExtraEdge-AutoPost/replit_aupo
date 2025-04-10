import { Express, Request, Response, NextFunction } from 'express';
import passport from 'passport';
import expressSession from 'express-session';
import { storage } from './storage';

// Setup auth middleware for Express
export function setupAuth(app: Express) {
  console.log('⚠️ Authentication is DISABLED for local development');

  // Add a simple middleware to provide a mock authenticated user
  app.use((req: any, res, next) => {
    // Add a mock user to the request
    req.isAuthenticated = function() { return true; };
    req.user = {
      id: 1,
      username: 'devuser',
      fullName: 'Development User',
      email: 'dev@example.com',
      googleId: null
    };
    next();
  });

  // Add mock auth routes
  app.get('/api/auth/google', (req, res) => {
    res.redirect('/post-preview');
  });

  app.get('/api/auth/logout', (req, res) => {
    res.redirect('/');
  });

  // API route to check authentication status
  app.get('/api/auth/status', (req, res) => {
    res.json({ 
      authenticated: req.isAuthenticated(),
      user: req.user
    });
  });
}

// Middleware to ensure a user is authenticated
export function ensureAuthenticated(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated()) {
    return next();
  }

  // If not authenticated, send 401 Unauthorized
  res.status(401).json({ error: "Authentication required" });
}