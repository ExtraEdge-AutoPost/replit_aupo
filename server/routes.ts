import { type Express, Router, Request, Response } from "express";
import { createServer, type Server } from "http";
import { log } from "./vite";

// Import modular routers
import uploadsRouter from './routes/uploads';
import setupRouter from './routes/setup';
import postsRouter from './routes/posts';
import usersRouter from './routes/users';
import authRouter from './routes/auth';
import instagramAccountsRouter from './routes/instagramAccounts';
import sharedPromptsRouter from './routes/sharedPrompts';
import accountPromptsRouter from './routes/accountPrompts';
import aiRouter from './routes/ai';
import { getTrendingKeywords } from "./utils/trends";

// Create a router for trending keywords
const trendsRouter = Router();

// GET /api/trending-keywords
trendsRouter.get('/trending-keywords', async (req: Request, res: Response) => {
  try {
    const keywords = await getTrendingKeywords();
    res.json({
      success: true,
      keywords
    });
  } catch (error) {
    console.error('Error fetching trending keywords:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch trending keywords'
    });
  }
});

// API Information
const API_INFO = {
  app: "Instagram Post Scheduler API",
  version: "1.0.0"
};

/**
 * Register API routes and create HTTP server
 * @param app Express application instance
 * @returns HTTP server instance
 */
export async function registerRoutes(app: Express): Promise<Server> {
  const apiRouter = Router();

  // Register API info route
  apiRouter.get('/info', (req, res) => {
    log("Accessing /api/info route");
    res.json({
      ...API_INFO,
      status: "OK"
    });
  });

  // Mount feature-specific routers
  const routeModules = [
    { path: '', router: uploadsRouter },            // Handles /api/upload-images
    { path: '', router: setupRouter },              // Handles /api/setup-account
    { path: '', router: postsRouter },              // Handles /api/posts/*, /api/draft-posts/* etc.
    { path: '', router: usersRouter },              // Handles /api/user/*, /api/users/*
    { path: '', router: authRouter },               // Handles /api/login, /api/signup
    { path: '', router: instagramAccountsRouter },  // Handles /api/instagram-accounts/*, /api/instagram-token/
    { path: '', router: sharedPromptsRouter },      // Handles /api/shared-prompt
    { path: '', router: accountPromptsRouter },     // Handles /api/account-prompt/*
    { path: '', router: trendsRouter },             // Handles /api/trending-keywords
    { path: '/ai', router: aiRouter },              // Handles /api/ai/*
  ];

  // Mount all route modules
  routeModules.forEach(({ path, router }) => {
    apiRouter.use(path, router);
  });

  // Mount the main API router under /api
  app.use('/api', apiRouter);

  // Create HTTP server
  const httpServer = createServer(app);
  
  log("API routes registered successfully.");
  return httpServer;
}
