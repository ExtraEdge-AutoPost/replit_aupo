import { type Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { upload } from "./utils/multer-config";
import { processImage, getImagePath } from "./utils/image-processor";
import { insertUserSchema, insertInstagramAccountSchema, insertPostSchema } from "../shared/schema";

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

  const httpServer = createServer(app);

  return httpServer;
}
