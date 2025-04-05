import { type Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { upload } from "./utils/multer-config";
import { processImage, getImagePath } from "./utils/image-processor";
import { insertUserSchema, insertInstagramAccountSchema, insertPostSchema } from "../shared/schema";

// Authentication middleware
function ensureAuthenticated(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ error: "Authentication required" });
}

export async function registerRoutes(app: Express): Promise<Server> {

  // API route for image upload
  app.post('/api/upload-images', upload.array('images', 10), async (req: Request, res: Response) => {
    try {
      const files = req.files as Express.Multer.File[];
      
      if (!files || files.length === 0) {
        return res.status(400).json({ error: 'No files were uploaded.' });
      }
      
      // Process each image (crop to Instagram dimensions)
      const processedImages = await Promise.all(
        files.map(async (file) => {
          try {
            const result = await processImage(file.path);
            return {
              originalName: file.originalname,
              fileName: result.fileName,
              width: result.width,
              height: result.height,
              url: `/uploads/${result.fileName}`
            };
          } catch (error) {
            console.error(`Error processing image ${file.originalname}:`, error);
            throw error;
          }
        })
      );
      
      res.status(200).json({ 
        success: true, 
        count: processedImages.length,
        images: processedImages 
      });
    } catch (error) {
      console.error('Error in upload route:', error);
      res.status(500).json({ 
        error: 'Failed to process uploaded images',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // API route for setting up account
  app.post('/api/setup-account', async (req: Request, res: Response) => {
    try {
      const { accountName, accountBio, images } = req.body;
      
      if (!accountName) {
        return res.status(400).json({ error: 'Account name is required.' });
      }
      
      if (!images || !Array.isArray(images) || images.length === 0) {
        return res.status(400).json({ error: 'At least one image is required.' });
      }
      
      // Create a temporary user (in a real app, you'd have authentication)
      const tempUsername = `user_${Date.now()}`;
      const tempPassword = `pass_${Date.now()}`;
      
      try {
        // Validate with zod schema
        const userData = insertUserSchema.parse({
          username: tempUsername,
          password: tempPassword,
        });
        
        // Create the user
        const user = await storage.createUser(userData);
        
        // Create the Instagram account
        const accountData = insertInstagramAccountSchema.parse({
          userId: user.id,
          accountName,
          accountType: "business",
        });
        
        const instagramAccount = await storage.createInstagramAccount(accountData);
        
        // Create posts for each image
        const posts = await Promise.all(
          images.map(async (image: any) => {
            const postData = insertPostSchema.parse({
              userId: user.id,
              instagramAccountId: instagramAccount.id,
              imageUrl: image.url,
              caption: accountBio || "",
              hashtags: "",
              status: "queued",
            });
            
            return await storage.createPost(postData);
          })
        );
        
        res.status(200).json({
          success: true,
          user: { id: user.id, username: user.username },
          account: { id: instagramAccount.id, name: instagramAccount.accountName },
          posts: posts.map(post => ({ id: post.id, imageUrl: post.imageUrl }))
        });
      } catch (error) {
        console.error('Error creating account:', error);
        throw error;
      }
    } catch (error) {
      console.error('Error in setup account route:', error);
      res.status(500).json({
        error: 'Failed to set up account',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // API route for publishing a post - protected by authentication
  app.post('/api/publish-post/:id', ensureAuthenticated, async (req: Request, res: Response) => {
    try {
      const postId = parseInt(req.params.id, 10);
      if (isNaN(postId)) {
        return res.status(400).json({ error: 'Invalid post ID' });
      }

      // Get the post
      const post = await storage.getPost(postId);
      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }

      // Check if user owns this post
      const user = req.user as any;
      if (post.userId !== user.id) {
        return res.status(403).json({ error: 'You do not have permission to publish this post' });
      }

      // Update the post status
      const updatedPost = await storage.updatePostStatus(postId, "published");
      
      // In a real app, you would send the post to Instagram API here
      
      res.status(200).json({
        success: true,
        post: updatedPost
      });
    } catch (error) {
      console.error('Error publishing post:', error);
      res.status(500).json({
        error: 'Failed to publish post',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // API route for publishing all posts - protected by authentication
  app.post('/api/publish-all-posts', ensureAuthenticated, async (req: Request, res: Response) => {
    try {
      const user = req.user as any;
      const posts = await storage.getPostsByUserId(user.id);
      
      if (!posts || posts.length === 0) {
        return res.status(404).json({ error: 'No posts found' });
      }

      // Update all posts to published
      const updatedPosts = await Promise.all(
        posts.map(async (post) => {
          if (post.status !== 'published') {
            return await storage.updatePostStatus(post.id, "published");
          }
          return post;
        })
      );
      
      // In a real app, you would send the posts to Instagram API here
      
      res.status(200).json({
        success: true,
        postsPublished: updatedPosts.length
      });
    } catch (error) {
      console.error('Error publishing all posts:', error);
      res.status(500).json({
        error: 'Failed to publish posts',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Simple test route for checking authentication status
  app.get('/api/auth/test', (req, res) => {
    res.json({
      authenticated: req.isAuthenticated(),
      sessionExists: !!req.session,
      userInfo: req.user ? {
        id: (req.user as any).id,
        username: (req.user as any).username,
        hasGoogleId: !!(req.user as any).googleId
      } : null
    });
  });

  // Add a route to serve the Google Client ID for frontend
  app.get('/api/auth/google-client-id', (req, res) => {
    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(500).json({ error: 'Google Client ID not configured on the server' });
    }
    res.json({ googleClientId: process.env.GOOGLE_CLIENT_ID });
  });
  
  // Add a route to specifically handle cross-origin redirect errors
  app.get('/auth-error-fix', (req, res) => {
    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Authentication Redirect</title>
        <script>
          // This is a backup mechanism to handle Google Auth cross-origin issues
          window.onload = function() {
            // Check for authentication errors
            const urlParams = new URLSearchParams(window.location.search);
            if (urlParams.has('error')) {
              console.error('Auth Error:', urlParams.get('error'));
              window.location.href = '/login?error=' + encodeURIComponent(urlParams.get('error'));
            } else {
              // Redirect to the intended destination
              window.location.href = '/post-preview';
            }
          };
        </script>
      </head>
      <body>
        <p>Redirecting...</p>
      </body>
      </html>
    `);
  });
  
  // Enhanced route to display environment information for debugging Google Auth
  app.get('/api/auth/env-info', (req, res) => {
    // Get the protocol and host from the request
    const protocol = req.headers['x-forwarded-proto'] || req.protocol;
    const host = req.headers.host || 'unknown-host';
    const origin = req.headers.origin || 'unknown-origin';
    
    // Build the expected callback URL based on current request
    const expectedCallbackUrl = `${protocol}://${host}/api/auth/google/callback`;
    
    // Calculate the base URL in multiple ways for comparison
    const baseUrl = process.env.BASE_URL || 
                   (process.env.REPL_SLUG && process.env.REPL_OWNER 
                     ? `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co`
                     : `${protocol}://${host}`);
    
    // Compare calculated baseUrl with what's in the request to help debugging
    const calculatedOrigin = `${protocol}://${host}`;
    const originMismatch = calculatedOrigin !== origin && origin !== 'unknown-origin';
    
    res.json({
      message: "Add these URLs to your Google Cloud Console for OAuth to work",
      viteEnvStatus: {
        clientId: process.env.VITE_GOOGLE_CLIENT_ID ? 'configured (value hidden)' : 'missing',
      },
      baseUrlOptions: {
        currentRequest: calculatedOrigin,
        fromEnv: process.env.BASE_URL || 'not set',
        fromReplit: process.env.REPL_SLUG && process.env.REPL_OWNER 
          ? `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co` 
          : 'not available',
        fromReplitId: process.env.REPL_ID 
          ? `https://${process.env.REPL_ID}.id.repl.co` 
          : 'not available',
        calculatedBaseUrl: baseUrl
      },
      authConfigInfo: {
        // List multiple possible origins to handle different scenarios
        authorizedJavaScriptOrigins: [
          baseUrl,
          calculatedOrigin,
          origin !== 'unknown-origin' ? origin : null,
          // Add replit.com format origins
          process.env.REPL_ID ? `https://${process.env.REPL_ID}.id.repl.co` : null,
          process.env.REPL_SLUG && process.env.REPL_OWNER 
            ? `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co` 
            : null
        ].filter(Boolean), // Filter out null values
        authorizedRedirectUris: [
          `${baseUrl}/api/auth/google/callback`,
          expectedCallbackUrl,
          // Add replit.com format callback URLs
          process.env.REPL_ID 
            ? `https://${process.env.REPL_ID}.id.repl.co/api/auth/google/callback` 
            : null,
          process.env.REPL_SLUG && process.env.REPL_OWNER 
            ? `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co/api/auth/google/callback` 
            : null
        ].filter(Boolean) // Filter out null values
      },
      // Credential status
      credentialStatus: {
        googleClientId: process.env.GOOGLE_CLIENT_ID ? 'configured (value hidden)' : 'missing',
        googleClientSecret: process.env.GOOGLE_CLIENT_SECRET ? 'configured (value hidden)' : 'missing',
        viteClientId: process.env.VITE_GOOGLE_CLIENT_ID ? 'configured (value hidden)' : 'missing',
      },
      // Session status
      sessionStatus: {
        isAuthenticated: req.isAuthenticated(),
        hasUser: !!req.user,
        hasSession: !!req.session,
        sessionID: req.sessionID ? 'Present (value hidden)' : 'Missing',
      },
      // Request info for debugging
      requestInfo: {
        protocol: protocol,
        host: req.headers.host,
        origin: req.headers.origin,
        referer: req.headers.referer,
        'user-agent': req.headers['user-agent'],
        'x-forwarded-for': req.headers['x-forwarded-for'],
        'x-forwarded-proto': req.headers['x-forwarded-proto'],
        remoteAddress: req.socket.remoteAddress,
      },
      // Alert about potential issues
      warnings: [
        !process.env.GOOGLE_CLIENT_ID ? 'GOOGLE_CLIENT_ID is missing in environment' : null,
        !process.env.GOOGLE_CLIENT_SECRET ? 'GOOGLE_CLIENT_SECRET is missing in environment' : null,
        !process.env.VITE_GOOGLE_CLIENT_ID ? 'VITE_GOOGLE_CLIENT_ID is missing in environment' : null,
        originMismatch ? `Request origin (${origin}) doesn't match calculated origin (${calculatedOrigin})` : null,
      ].filter(Boolean) // Filter out null values
    });
  });

  const httpServer = createServer(app);

  return httpServer;
}
