import { type Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { db } from "./db";
import { upload } from "./utils/multer-config";
import { processImage, getImagePath, deleteMediaFile } from "./utils/image-processor";
import trendsRouter from './api/trends';
import { 
  insertUserSchema, 
  insertInstagramAccountSchema, 
  insertPostSchema,
  type InsertPost,
  type InsertInstagramAccount
} from "../shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {

  // Register trends router
  app.use('/api', trendsRouter);

  // API route for media upload (images and videos)
  app.post('/api/upload-images', upload.array('images', 10), async (req: Request, res: Response) => {
    try {
      const files = req.files as Express.Multer.File[];
      
      if (!files || files.length === 0) {
        return res.status(400).json({ error: 'No files were uploaded.' });
      }
      
      // Process each media file (image or video)
      const processedMedia = await Promise.all(
        files.map(async (file) => {
          try {
            const result = await processImage(file.path);
            return {
              originalName: file.originalname,
              fileName: result.fileName,
              width: result.width,
              height: result.height,
              url: `/uploads/${result.fileName}`,
              isVideo: result.isVideo,
              duration: result.duration || null,
              type: result.isVideo ? 'video' : 'image'
            };
          } catch (error) {
            console.error(`Error processing file ${file.originalname}:`, error);
            throw error;
          }
        })
      );
      
      res.status(200).json({ 
        success: true, 
        count: processedMedia.length,
        images: processedMedia  // Keeping 'images' field for backward compatibility
      });
    } catch (error) {
      console.error('Error in upload route:', error);
      res.status(500).json({ 
        error: 'Failed to process uploaded files',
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
      
      // Create a temporary user for this upload
      const tempUsername = `user_${Date.now()}`;
      
      try {
        // Validate with zod schema
        const userData = insertUserSchema.parse({
          username: tempUsername,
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

  // API route for publishing a post
  app.post('/api/publish-post/:id', async (req: Request, res: Response) => {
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

  // API route for saving draft posts
  app.post('/api/draft-posts', async (req: Request, res: Response) => {
    try {
      const { userId, instagramAccountId, imageUrl, caption, hashtags, scheduledFor } = req.body;
      
      if (!userId || !instagramAccountId) {
        return res.status(400).json({ error: 'User ID and Instagram account ID are required.' });
      }
      
      // Validate with zod schema
      const postData = insertPostSchema.parse({
        userId,
        instagramAccountId,
        imageUrl,
        caption: caption || "",
        hashtags: hashtags || "",
        scheduledFor: scheduledFor ? new Date(scheduledFor) : undefined,
        status: "draft"
      });
      
      // Create the draft post
      const post = await storage.createDraftPost(postData);
      
      res.status(200).json({
        success: true,
        post
      });
    } catch (error) {
      console.error('Error saving draft post:', error);
      res.status(500).json({
        error: 'Failed to save draft post',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
  
  // API route for saving multiple draft posts at once
  app.post('/api/draft-posts/batch', async (req: Request, res: Response) => {
    try {
      const { userId, instagramAccountId, posts } = req.body;
      
      if (!userId || !Array.isArray(posts) || posts.length === 0) {
        return res.status(400).json({ error: 'User ID and posts array are required.' });
      }
      
      // Check if the user exists
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      
      // Check if the user has an Instagram account
      // If not, create one with the same name as the username
      let accountId = instagramAccountId;
      if (!accountId) {
        // Check if user already has Instagram accounts
        const accounts = await storage.getInstagramAccountsByUserId(userId);
        
        if (accounts && accounts.length > 0) {
          // Use the first account if available
          accountId = accounts[0].id;
        } else {
          // Create a new Instagram account for this user
          try {
            const accountData = insertInstagramAccountSchema.parse({
              userId: userId,
              accountName: user.username || `user_${userId}`,
              accountType: "business",
            });
            
            const newAccount = await storage.createInstagramAccount(accountData);
            accountId = newAccount.id;
            console.log(`Created new Instagram account ${accountId} for user ${userId}`);
          } catch (error) {
            console.error('Error creating Instagram account:', error);
            return res.status(500).json({
              error: 'Failed to create Instagram account',
              details: error instanceof Error ? error.message : 'Unknown error'
            });
          }
        }
      }
      
      // Create each draft post with the account ID
      const createdPosts = await Promise.all(
        posts.map(async (postData: any) => {
          try {
            // Validate with zod schema
            const validPostData = insertPostSchema.parse({
              userId,
              instagramAccountId: accountId,
              imageUrl: postData.imageUrl,
              caption: postData.caption || "",
              hashtags: postData.hashtags || "",
              scheduledFor: postData.scheduledFor ? new Date(postData.scheduledFor) : undefined,
              status: "draft"
            });
            
            // Create the draft post
            return await storage.createDraftPost(validPostData);
          } catch (error) {
            console.error('Error creating individual draft post:', error);
            return null;
          }
        })
      );
      
      // Filter out any posts that failed to create
      const successfulPosts = createdPosts.filter(post => post !== null);
      
      res.status(200).json({
        success: true,
        posts: successfulPosts,
        total: successfulPosts.length
      });
    } catch (error) {
      console.error('Error saving batch of draft posts:', error);
      res.status(500).json({
        error: 'Failed to save draft posts',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // API route for updating a draft post
  app.put('/api/draft-posts/:postId', async (req: Request, res: Response) => {
    try {
      const postId = parseInt(req.params.postId, 10);
      if (isNaN(postId)) {
        return res.status(400).json({ error: 'Invalid post ID' });
      }
      
      const { caption, hashtags, scheduledFor } = req.body;
      
      // First check if the post exists
      const post = await storage.getPost(postId);
      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }
      
      // Only update fields that are provided
      const updateData: Partial<InsertPost> = {};
      if (caption !== undefined) updateData.caption = caption;
      if (hashtags !== undefined) updateData.hashtags = hashtags;
      if (scheduledFor !== undefined) updateData.scheduledFor = new Date(scheduledFor);
      
      // Update the post
      const updatedPost = await storage.updatePost(postId, updateData);
      
      res.status(200).json({
        success: true,
        post: updatedPost
      });
    } catch (error) {
      console.error('Error updating draft post:', error);
      res.status(500).json({
        error: 'Failed to update draft post',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
  
  // API route for deleting a draft post
  app.delete('/api/draft-posts/:postId', async (req: Request, res: Response) => {
    try {
      const postId = parseInt(req.params.postId, 10);
      if (isNaN(postId)) {
        return res.status(400).json({ error: 'Invalid post ID' });
      }
      
      // First check if the post exists
      const post = await storage.getPost(postId);
      if (!post) {
        return res.status(404).json({ error: 'Post not found' });
      }
      
      // Delete the post
      await storage.deletePost(postId);
      
      res.status(200).json({
        success: true,
        message: 'Post deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting draft post:', error);
      res.status(500).json({
        error: 'Failed to delete draft post',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // API route for getting draft posts by user ID
  app.get('/api/draft-posts/:userId', async (req: Request, res: Response) => {
    try {
      const userId = parseInt(req.params.userId, 10);
      if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }
      
      // Get all draft posts for this user
      const posts = await storage.getDraftPostsByUserId(userId);
      
      res.status(200).json({
        success: true,
        posts
      });
    } catch (error) {
      console.error('Error retrieving draft posts:', error);
      res.status(500).json({
        error: 'Failed to retrieve draft posts',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
  
  // API route for publishing all posts
  app.post('/api/publish-all-posts', async (req: Request, res: Response) => {
    try {
      // Get the latest user from the database (simplification)
      const users = await storage.getAllUsers();
      const user = users.length > 0 ? users[0] : null;
      
      if (!user) {
        return res.status(404).json({ error: 'No user found to publish posts for' });
      }
      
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

  // Simple info route
  app.get('/api/info', (req, res) => {
    res.json({
      app: "Instagram Post Scheduler",
      version: "1.0.0"
    });
  });
  
  // Get user info
  app.get('/api/user/:userId', async (req: Request, res: Response) => {
    try {
      const userId = parseInt(req.params.userId, 10);
      if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      
      res.status(200).json({
        success: true,
        user: {
          id: user.id,
          username: user.username,
          fullName: user.fullName,
          email: user.email,
          profilePicture: user.profilePicture
        }
      });
    } catch (error) {
      console.error('Error getting user info:', error);
      res.status(500).json({
        error: 'Failed to get user information',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
  
  // Get Instagram accounts for a user
  app.get('/api/instagram-accounts/:userId', async (req: Request, res: Response) => {
    try {
      const userId = parseInt(req.params.userId, 10);
      if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }
      
      // Check if the user exists
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      
      // Get Instagram accounts for this user
      const accounts = await storage.getInstagramAccountsByUserId(userId);
      
      res.status(200).json({
        success: true,
        accounts
      });
    } catch (error) {
      console.error('Error getting Instagram accounts:', error);
      res.status(500).json({
        error: 'Failed to get Instagram accounts',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
  
  // Create a new Instagram account
  app.post('/api/instagram-accounts', async (req: Request, res: Response) => {
    try {
      const { userId, accountName, accountType } = req.body;
      
      if (!userId || !accountName) {
        return res.status(400).json({ error: 'User ID and account name are required' });
      }
      
      // Check if the user exists
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      
      // Validate with zod schema
      const accountData = insertInstagramAccountSchema.parse({
        userId,
        accountName,
        accountType: accountType || "business",
      });
      
      // Create the Instagram account
      const account = await storage.createInstagramAccount(accountData);
      
      res.status(201).json({
        success: true,
        account
      });
    } catch (error) {
      console.error('Error creating Instagram account:', error);
      res.status(500).json({
        error: 'Failed to create Instagram account',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
  
  // Update an Instagram account
  app.put('/api/instagram-accounts/:accountId', async (req: Request, res: Response) => {
    try {
      const accountId = parseInt(req.params.accountId, 10);
      if (isNaN(accountId)) {
        return res.status(400).json({ error: 'Invalid account ID' });
      }
      
      // Check if any updateable fields were provided
      const { accountName, accessToken, accountType, bio } = req.body;
      if (!accountName && !accessToken && !accountType && bio === undefined) {
        return res.status(400).json({ error: 'No valid fields to update' });
      }
      
      // First check if the account exists
      const account = await storage.getInstagramAccount(accountId);
      if (!account) {
        return res.status(404).json({ error: 'Instagram account not found' });
      }
      
      // Prepare update data
      const updateData: any = {};
      if (accountName) updateData.accountName = accountName;
      if (accessToken) updateData.accessToken = accessToken;
      if (accountType) updateData.accountType = accountType;
      if (bio !== undefined) {
        // We need to handle bio differently as it's not in the schema
        // In a real app, you would update the schema to include bio
        // For now, we'll just update the account name with this info
        updateData.accountName = accountName || `${account.accountName} (${bio.substring(0, 20)}...)`;
      }
      
      // Update the account in database
      const updatedAccount = await storage.updateInstagramAccount(accountId, updateData);
      
      res.status(200).json({
        success: true,
        account: updatedAccount
      });
    } catch (error) {
      console.error('Error updating Instagram account:', error);
      res.status(500).json({
        error: 'Failed to update Instagram account',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
  
  // User authentication routes
  app.post('/api/login', async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
      }
      
      // Find user by email
      const users = await storage.getAllUsers();
      const user = users.find(u => u.email === email);
      
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
      
      // In a real app, you would check the password hash here
      // For now, we'll just check if the passwords match
      if (user.password !== password) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
      
      // Return user data (excluding password)
      const { password: _, ...userWithoutPassword } = user;
      res.status(200).json({ 
        success: true, 
        user: userWithoutPassword 
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ 
        error: 'An error occurred during login',
        details: error instanceof Error ? error.message : 'Unknown error' 
      });
    }
  });
  
  app.post('/api/signup', async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
      }
      
      // Check if user already exists
      const users = await storage.getAllUsers();
      const existingUser = users.find(u => u.email === email);
      
      if (existingUser) {
        return res.status(409).json({ error: 'User with this email already exists' });
      }
      
      // Create new user
      // In a real app, you would hash the password before storing it
      const newUser = await storage.createUser({
        username: email.split('@')[0], // Generate a username from email
        email,
        password,
      });
      
      // Return user data (excluding password)
      const { password: _, ...userWithoutPassword } = newUser;
      res.status(201).json({ 
        success: true, 
        user: userWithoutPassword 
      });
    } catch (error) {
      console.error('Signup error:', error);
      res.status(500).json({ 
        error: 'An error occurred during signup',
        details: error instanceof Error ? error.message : 'Unknown error' 
      });
    }
  });
  
  // API endpoint to delete a user account
  app.delete('/api/users/:userId', async (req: Request, res: Response) => {
    try {
      const userId = parseInt(req.params.userId);
      
      if (isNaN(userId)) {
        return res.status(400).json({ 
          success: false, 
          error: 'Invalid user ID' 
        });
      }
      
      // First check if the user exists
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ 
          success: false, 
          error: 'User not found' 
        });
      }
      
      // Get all posts for this user to find media files to delete
      try {
        const userPosts = await storage.getPostsByUserId(userId);
        console.log(`Found ${userPosts.length} posts to clean up for user ${userId}`);
        
        // Log the image URLs for debugging
        userPosts.forEach((post, index) => {
          console.log(`Post ${index + 1} imageUrl: ${post.imageUrl}`);
        });
        
        // Delete all media files associated with this user's posts
        let deletedMediaCount = 0;
        const mediaDeleteResults = await Promise.all(
          userPosts.map(async (post) => {
            if (post.imageUrl) {
              console.log(`Attempting to delete media file: ${post.imageUrl}`);
              const filename = post.imageUrl.split('/').pop();
              console.log(`Extracted filename: ${filename}`);
              
              const result = await deleteMediaFile(post.imageUrl);
              console.log(`Delete result for ${filename}: ${result}`);
              
              if (result) deletedMediaCount++;
              return result;
            }
            return false;
          })
        );
        
        console.log(`Deleted ${deletedMediaCount} media files for user ${userId}`);
      } catch (mediaError) {
        console.error('Error while deleting user media files:', mediaError);
        // Continue with user deletion even if media deletion fails
      }
      
      // Delete the user (this will cascade delete posts due to foreign key constraint)
      await storage.deleteUser(userId);
      
      res.status(200).json({ 
        success: true, 
        message: 'User account and all associated media deleted successfully' 
      });
    } catch (error) {
      console.error('Error deleting user account:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to delete user account',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
  
  // Removed streak-related endpoints
  
  // Removed rewards-related endpoints

  const httpServer = createServer(app);

  return httpServer;
}
