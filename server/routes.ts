import { type Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { upload } from "./utils/multer-config";
import { processImage, getImagePath } from "./utils/image-processor";
import { 
  insertUserSchema, 
  insertInstagramAccountSchema, 
  insertPostSchema,
  insertStreakRewardSchema
} from "../shared/schema";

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
      
      // Update the user's streak
      const updatedUser = await storage.updateUserStreak(post.userId);
      
      // Get user's rewards to return with response
      const rewards = await storage.getUserRewards(post.userId);
      const unlockedRewards = rewards.filter(r => 
        r.unlockedAt && new Date(r.unlockedAt).toDateString() === new Date().toDateString()
      );
      
      res.status(200).json({
        success: true,
        post: updatedPost,
        user: {
          id: updatedUser.id,
          username: updatedUser.username,
          currentStreak: updatedUser.currentStreak,
          longestStreak: updatedUser.longestStreak
        },
        streakUpdated: true,
        newRewardsUnlocked: unlockedRewards.length > 0
      });
    } catch (error) {
      console.error('Error publishing post:', error);
      res.status(500).json({
        error: 'Failed to publish post',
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
      
      // Update the user's streak (only once regardless of how many posts)
      const unpublishedPostsCount = posts.filter(post => post.status !== 'published').length;
      let updatedUser = user;
      let streakUpdated = false;
      let newRewardsUnlocked = false;
      
      if (unpublishedPostsCount > 0) {
        updatedUser = await storage.updateUserStreak(user.id);
        streakUpdated = true;
        
        // Check if any new rewards were unlocked
        const rewards = await storage.getUserRewards(user.id);
        const unlockedRewards = rewards.filter(r => 
          r.unlockedAt && new Date(r.unlockedAt).toDateString() === new Date().toDateString()
        );
        newRewardsUnlocked = unlockedRewards.length > 0;
      }
      
      res.status(200).json({
        success: true,
        postsPublished: updatedPosts.length,
        user: {
          id: updatedUser.id,
          username: updatedUser.username,
          currentStreak: updatedUser.currentStreak,
          longestStreak: updatedUser.longestStreak,
          totalRewards: updatedUser.streakRewards
        },
        streakUpdated,
        newRewardsUnlocked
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
  
  // Update user streak when a post is published
  app.post('/api/streak/update/:userId', async (req: Request, res: Response) => {
    try {
      const userId = parseInt(req.params.userId, 10);
      if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }
      
      // Update the user's streak
      const user = await storage.updateUserStreak(userId);
      
      // Get user's rewards
      const rewards = await storage.getUserRewards(userId);
      
      res.status(200).json({
        success: true,
        user: {
          id: user.id,
          username: user.username,
          currentStreak: user.currentStreak,
          longestStreak: user.longestStreak,
          totalRewards: user.streakRewards
        },
        rewards: rewards.length
      });
    } catch (error) {
      console.error('Error updating streak:', error);
      res.status(500).json({
        error: 'Failed to update streak',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
  
  // Get user's streak info and rewards
  app.get('/api/streak/:userId', async (req: Request, res: Response) => {
    try {
      const userId = parseInt(req.params.userId, 10);
      if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }
      
      // Get the user data
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      
      // Get user's rewards
      const rewards = await storage.getUserRewards(userId);
      
      // Get all possible rewards
      const allRewards = await storage.getAllStreakRewards();
      
      res.status(200).json({
        success: true,
        user: {
          id: user.id,
          username: user.username,
          currentStreak: user.currentStreak,
          longestStreak: user.longestStreak,
          totalRewards: user.streakRewards
        },
        rewards: rewards.map(reward => ({
          id: reward.id,
          rewardId: reward.rewardId,
          isActive: reward.isActive,
          unlockedAt: reward.unlockedAt
        })),
        availableRewards: allRewards.map(reward => ({
          id: reward.id,
          name: reward.name,
          description: reward.description,
          streakRequired: reward.streakRequired,
          type: reward.type,
          asset: reward.asset
        }))
      });
    } catch (error) {
      console.error('Error getting streak info:', error);
      res.status(500).json({
        error: 'Failed to get streak information',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
  
  // Create a new reward
  app.post('/api/rewards', async (req: Request, res: Response) => {
    try {
      const { name, description, streakRequired, type, asset } = req.body;
      
      // Validate with zod schema
      const rewardData = insertStreakRewardSchema.parse({
        name,
        description,
        streakRequired,
        type,
        asset
      });
      
      const reward = await storage.createStreakReward(rewardData);
      
      res.status(201).json({
        success: true,
        reward
      });
    } catch (error) {
      console.error('Error creating reward:', error);
      res.status(500).json({
        error: 'Failed to create reward',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
  
  // Get all rewards
  app.get('/api/rewards', async (req: Request, res: Response) => {
    try {
      const rewards = await storage.getAllStreakRewards();
      
      res.status(200).json({
        success: true,
        rewards: rewards.map(reward => ({
          id: reward.id,
          name: reward.name,
          description: reward.description,
          streakRequired: reward.streakRequired,
          type: reward.type,
          asset: reward.asset
        }))
      });
    } catch (error) {
      console.error('Error getting rewards:', error);
      res.status(500).json({
        error: 'Failed to get rewards',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
  
  // Activate or deactivate a user reward
  app.patch('/api/user-rewards/:id', async (req: Request, res: Response) => {
    try {
      const rewardId = parseInt(req.params.id, 10);
      if (isNaN(rewardId)) {
        return res.status(400).json({ error: 'Invalid reward ID' });
      }
      
      const { isActive } = req.body;
      if (typeof isActive !== 'boolean') {
        return res.status(400).json({ error: 'isActive must be a boolean' });
      }
      
      const updatedReward = await storage.setUserRewardActive(rewardId, isActive);
      
      res.status(200).json({
        success: true,
        reward: updatedReward
      });
    } catch (error) {
      console.error('Error updating user reward:', error);
      res.status(500).json({
        error: 'Failed to update user reward',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
