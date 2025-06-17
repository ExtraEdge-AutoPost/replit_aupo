
import 'dotenv/config';
import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { initializeDatabase } from "./db";
import path from 'path';
import fs from 'fs';
import cron from 'node-cron';
import { uploadScheduledPost } from './utils/schedule';

// Constants
const PORT = 5000;
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
const PUBLIC_DIR = path.join(process.cwd(), 'public');

/**
 * Ensure required directories exist
 */
function ensureDirectories() {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

/**
 * Configure Express middlewares
 */
function configureMiddlewares(app: express.Express) {
  // Base middleware
  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));

  // Host header modification (selective for non-WebSocket requests)
  app.use((req, res, next) => {
    const isWebSocketRequest = req.headers.upgrade && 
                              req.headers.upgrade.toLowerCase() === 'websocket';
    
    if (!isWebSocketRequest && req.headers.host && req.headers.host.includes('replit')) {
      req.headers.host = 'localhost:5000';
    }
    next();
  });

  // Global CORS middleware
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 
               'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  // Request logging middleware
  app.use((req, res, next) => {
    const start = Date.now();
    const path = req.path;
    let capturedJsonResponse: Record<string, any> | undefined = undefined;

    const originalResJson = res.json;
    res.json = function (bodyJson, ...args) {
      capturedJsonResponse = bodyJson;
      return originalResJson.apply(res, [bodyJson, ...args]);
    };

    res.on("finish", () => {
      const duration = Date.now() - start;
      if (path.startsWith("/api")) {
        let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
        if (capturedJsonResponse) {
          logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
        }

        if (logLine.length > 80) {
          logLine = logLine.slice(0, 79) + "…";
        }

        log(logLine);
      }
    });

    next();
  });
}

/**
 * Configure static file serving
 */
function configureStaticServing(app: express.Express) {
  // Serve uploaded files with caching
  app.use('/uploads', (req, res, next) => {
    res.setHeader('Cache-Control', 'public, max-age=86400'); // Cache for 1 day
    next();
  }, express.static(UPLOADS_DIR));

  // Serve static demo files
  app.use('/demo', (req, res, next) => {
    // CORS for demo content
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
    res.setHeader('Cache-Control', 'no-cache');
    
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    
    next();
  }, express.static(PUBLIC_DIR));

  // Demo page route
  app.get('/demo', (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
    
    res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
  });
}

/**
 * Configure error handling
 */
function configureErrorHandling(app: express.Express) {
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });
}

/**
 * Find an available port starting from the given port
 */
async function findAvailablePort(startPort: number): Promise<number> {
  const { createServer } = await import('net');
  return new Promise((resolve) => {
    const server = createServer();
    server.listen(startPort, '0.0.0.0', () => {
      server.close(() => resolve(startPort));
    });
    server.on('error', async () => {
      const nextPort = await findAvailablePort(startPort + 1);
      resolve(nextPort);
    });
  });
}

/**
 * Initialize and start the server
 */
async function startServer() {
  // Ensure required directories exist
  ensureDirectories();
  
  // Create Express app
  const app = express();
  
  // Configure middleware
  configureMiddlewares(app);
  
  // Configure static file serving
  configureStaticServing(app);
  
  try {
    // Initialize database
    log("Initializing database...");
    await initializeDatabase();
    log("Database initialized successfully");
  } catch (error) {
    log(`Error initializing database: ${error instanceof Error ? error.message : String(error)}`);
    log("The application will continue, but database functionality may be limited");
  }
  
  // Register API routes
  const server = await registerRoutes(app);
  
  // Configure error handling
  configureErrorHandling(app);
  
  // Set up Vite or serve static files based on environment
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // Schedule cron job
  cron.schedule('*/2 * * * * ', async () => {
    uploadScheduledPost()
  });
  
  // Find available port and start server
  const availablePort = await findAvailablePort(PORT);
  if (availablePort !== PORT) {
    log(`Port ${PORT} is busy, using port ${availablePort} instead`);
  }
  
  server.listen({
    port: availablePort,
    host: "0.0.0.0"
  }, () => {
    log(`Server running at http://0.0.0.0:${availablePort}`);
  });

  // Handle server errors
  server.on('error', (error) => {
    log(`Server error: ${error.message}`);
  });

  // Prevent the process from exiting
  process.on('SIGTERM', () => {
    log('SIGTERM received, shutting down gracefully');
    server.close(() => {
      process.exit(0);
    });
  });

  process.on('SIGINT', () => {
    log('SIGINT received, shutting down gracefully');
    server.close(() => {
      process.exit(0);
    });
  });
}

// Start the server
startServer().catch(error => {
  log(`Fatal error starting server: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
