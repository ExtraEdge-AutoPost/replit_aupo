import { Router, Request, Response } from "express";
import { storage } from "../storage";
import { insertUserSchema, insertInstagramAccountSchema, insertPostSchema } from "../../shared/schema";

const router = Router();

// API route for setting up account
router.post('/setup-account', async (req: Request, res: Response) => {
  try {
    let { accountName, accountBio, images, businessName } = req.body;

    // Trim whitespace from inputs
    accountName = accountName?.trim();
    accountBio = accountBio?.trim();
    businessName = businessName?.trim();

    // Use businessName as default if accountName is empty
    if (!accountName && businessName) {
      accountName = businessName;
      console.log(`Using business name '${businessName}' as default account name.`); // Log default usage
    }

    // Use businessName as default if accountBio is empty
    if (!accountBio && businessName) {
      accountBio = businessName;
      console.log(`Using business name '${businessName}' as default account bio.`); // Log default usage
    }
    
    // Check again if accountName is still empty (meaning businessName was also empty)
    if (!accountName) {
      console.error("Setup error: Account name is required and could not be defaulted from business name."); // Updated error log
      return res.status(400).json({ error: 'Account name is required.' });
    }
    
    if (!images || !Array.isArray(images) || images.length === 0) {
      console.error("Setup error: Images missing or invalid."); // Added error log
      return res.status(400).json({ error: 'At least one image is required.' });
    }
    
    // Create a temporary user for this upload
    const tempUsername = `user_${Date.now()}`;
    console.log(`Attempting setup for temporary user: ${tempUsername} with account: ${accountName}`); // Added info log
    
    try {
      // Validate user data
      const userData = insertUserSchema.parse({
        username: tempUsername,
      });
      
      // Create the user
      const user = await storage.createUser(userData);
      console.log(`Created temporary user ID: ${user.id}`); // Added info log
      
      // Create the Instagram account
      const accountData = insertInstagramAccountSchema.parse({
        userId: user.id,
        accountName, // Use potentially defaulted accountName
        bio: accountBio || "Business information", // Use potentially defaulted bio or schema default
        businessName: businessName || "Business name", // Use provided business name or schema default
        accountType: "business", // Defaulting to business
      });
      
      const instagramAccount = await storage.createInstagramAccount(accountData);
      console.log(`Created Instagram account ID: ${instagramAccount.id} for user ID: ${user.id}`); // Added info log
      
      // Create posts for each image
      const posts = await Promise.all(
        images.map(async (image: any, index: number) => {
          // Basic validation for image object structure
          if (!image || typeof image.url !== 'string') {
            console.error(`Setup error: Invalid image data at index ${index}. Skipping.`); // Added error log
            return null; // Skip this image if data is invalid
          }
          try {
            const postData = insertPostSchema.parse({
              userId: user.id,
              instagramAccountId: instagramAccount.id,
              imageUrl: image.url,
              caption: accountBio || "", // Use potentially defaulted bio or empty string
              hashtags: "", // Default hashtags
              status: "queued", // Default status
            });
            
            const createdPost = await storage.createPost(postData);
            console.log(`Created post ID: ${createdPost.id} for image: ${image.url}`); // Added info log
            return createdPost;
          } catch (postError) {
            console.error(`Setup error: Failed to create post for image ${image.url}:`, postError); // Added specific error log
            return null; // Indicate failure for this specific post
          }
        })
      );
      
      // Filter out nulls (posts that failed to create)
      const successfulPosts = posts.filter(post => post !== null);
      console.log(`Successfully created ${successfulPosts.length} posts during setup.`); // Added info log
      
      res.status(200).json({
        success: true,
        user: { id: user.id, username: user.username },
        account: { id: instagramAccount.id, name: instagramAccount.accountName },
        posts: successfulPosts.map(post => ({ id: post.id, imageUrl: post.imageUrl }))
      });
    } catch (dbError) {
      // Catch errors from user/account/post creation
      console.error('Error during database operations in setup account:', dbError); // Added specific error log
      // Consider cleaning up created user/account if subsequent steps fail
      res.status(500).json({ 
        error: 'Failed during account or post creation', 
        details: dbError instanceof Error ? dbError.message : 'Unknown database error' 
      });
    }
  } catch (error) {
    console.error('Error in /api/setup-account route:', error); // Enhanced log
    res.status(500).json({
      error: 'Failed to set up account',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router; 