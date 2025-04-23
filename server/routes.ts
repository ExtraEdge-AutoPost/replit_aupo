import { type Express, Router } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { db } from "./db";
import { upload } from "./utils/multer-config";
import { processImage, getImagePath, deleteMediaFile } from "./utils/image-processor";
import trendsRouter from './routes/trends';
import { 
  insertUserSchema, 
  insertInstagramAccountSchema, 
  insertPostSchema,
  type InsertPost,
  type InsertInstagramAccount
} from "../shared/schema";

// Import modular routers
import uploadsRouter from './routes/uploads';
import setupRouter from './routes/setup';
import postsRouter from './routes/posts';
import usersRouter from './routes/users';
import authRouter from './routes/auth';
import instagramAccountsRouter from './routes/instagramAccounts';

export async function registerRoutes(app: Express): Promise<Server> {

  const apiRouter = Router();

  // Mount modular routers under /api
  apiRouter.use(uploadsRouter);        // Handles /api/upload-images
  apiRouter.use(setupRouter);          // Handles /api/setup-account
  apiRouter.use(postsRouter);          // Handles /api/posts/*, /api/draft-posts/* etc.
  apiRouter.use(usersRouter);          // Handles /api/user/*, /api/users/*
  apiRouter.use(authRouter);           // Handles /api/login, /api/signup
  apiRouter.use(instagramAccountsRouter); // Handles /api/instagram-accounts/*
  apiRouter.use(trendsRouter);         // Handles /api/trending-keywords

  // Simple info route (kept here or could be in its own module)
  apiRouter.get('/info', (req, res) => {
    console.log("Accessing /api/info route"); // Info log
    res.json({
      app: "Instagram Post Scheduler API",
      version: "1.0.0",
      status: "OK"
    });
  });

  // Mount the main API router
  app.use('/api', apiRouter);

  // Create HTTP server
  const httpServer = createServer(app);

  console.log("API routes registered successfully."); // Info log
  return httpServer;
}
