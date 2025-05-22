import { Router, Request, Response } from "express";
import { storage } from "../storage";
import {
  insertPostSchema,
  insertInstagramAccountSchema,
  type InsertPost,
} from "../../shared/schema";
import { ZodError } from "zod";
import { parseTaggedContent } from "../utils/contentParser";

const router = Router();

// Helper function to parse ID from request params
const parseIdParam = (param: string): number => {
  const id = parseInt(param, 10);
  if (isNaN(id)) {
    throw new Error("Invalid ID parameter");
  }
  return id;
};

// --- Draft Post Routes --- //

// GET draft posts by user ID
router.get("/draft-posts/:userId", async (req: Request, res: Response) => {
  const { userId: userIdParam } = req.params;
  try {
    const userId = parseIdParam(userIdParam);
    console.log(`Retrieving draft posts for user ID: ${userId}`); // Info log

    const posts = await storage.getDraftPostsByUserId(userId);
    console.log(`Found ${posts.length} draft posts for user ID: ${userId}`); // Info log

    res.status(200).json({ success: true, posts });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error(
      `Error retrieving draft posts for user param "${userIdParam}":`,
      error,
    ); // Error log
    if (message === "Invalid ID parameter") {
      res
        .status(400)
        .json({ success: false, error: "Invalid user ID format." });
    } else {
      res.status(500).json({
        success: false,
        error: "Failed to retrieve draft posts",
        details: message,
      });
    }
  }
});

// POST create single draft post
// router.post("/draft-posts", async (req: Request, res: Response) => {
//   try {
//     const {
//       userId,
//       instagramAccountId,
//       imageUrl,
//       headline,
//       caption,
//       hashtags,
//       scheduledFor,
//     } = req.body;

//     // Basic check for required IDs
//     if (!userId || !instagramAccountId) {
//       console.error(
//         "Create draft error: Missing userId or instagramAccountId.",
//       ); // Error log
//       return res.status(400).json({
//         success: false,
//         error: "User ID and Instagram account ID are required.",
//       });
//     }

//     // Parse the caption to extract tagged content if available
//     const captionText = caption || "";
//     const parsedContent = parseTaggedContent(captionText);

//     // Validate with zod schema
//     const postData = insertPostSchema.parse({
//       userId,
//       instagramAccountId,
//       imageUrl,
//       caption: captionText,
//       headline: parsedContent.headline,
//       hashtags: parsedContent.hashtags || hashtags || "",
//       scheduledFor: scheduledFor ? new Date(scheduledFor) : undefined,
//       status: "draft", // Explicitly set status
//     });

//     console.log(
//       `Creating draft post for user ID: ${userId}, account ID: ${instagramAccountId}`,
//     ); // Info log
//     const post = await storage.createDraftPost(postData);
//     console.log(`Successfully created draft post ID: ${post.id}`); // Info log

//     res.status(200).json({ success: true, post });
//   } catch (error) {
//     console.error("Error saving draft post:", error); // Error log
//     if (error instanceof ZodError) {
//       res.status(400).json({
//         success: false,
//         error: "Invalid post data provided.",
//         details: error.errors,
//       });
//     } else {
//       res.status(500).json({
//         success: false,
//         error: "Failed to save draft post",
//         details: error instanceof Error ? error.message : "Unknown error",
//       });
//     }
//   }
// });

// POST create multiple draft posts
router.post("/draft-posts/batch", async (req: Request, res: Response) => {
  const { userId, instagramAccountId, instagramAccountName, instagramBusinessName, instagramBio, posts: postsData } = req.body;
  let accountId = instagramAccountId;

  try {
    if (!userId || !Array.isArray(postsData) || postsData.length === 0) {
      console.error(
        "Batch draft error: Missing userId or invalid posts array.",
      ); // Error log
      return res.status(400).json({
        success: false,
        error: "User ID and a non-empty posts array are required.",
      });
    }

    const parsedUserId = parseIdParam(String(userId)); // Validate user ID format early
    console.log(`Starting batch draft post creation for user ID: ${parsedUserId}`); // Info log

    // Check if the user exists
    const user = await storage.getUser(parsedUserId);
    if (!user) {
      console.error(
        `Batch draft error: User not found for ID: ${parsedUserId}`,
      ); // Error log
      return res.status(404).json({ success: false, error: "User not found" });
    }

    // Determine Instagram Account ID if not provided
    if (!accountId) {
      console.log(
        `No account ID provided for user ${parsedUserId}, checking existing accounts...`,
      ); // Info log
      const accounts = await storage.getInstagramAccountsByUserId(parsedUserId);
      if (accounts && accounts.length > 0) {
        accountId = accounts[0].id;
        console.log(`Using existing account ID: ${accountId}`); // Info log
      } else {
        console.log(`No existing accounts found for user ${parsedUserId}, creating a new one...`,); // Info log
        try {
          const accountData = insertInstagramAccountSchema.parse({
            userId: parsedUserId,
            accountName: instagramAccountName,
            businessName: instagramBusinessName,
            bio: instagramBio,
          });
          const newAccount = await storage.createInstagramAccount(accountData);
          accountId = newAccount.id;
          console.log(`Created and using new Instagram account ID: ${accountId}`); // Info log
          console.log(`newAccount: ${JSON.stringify(newAccount)}`);
        } catch (accError) {
          console.error(`Batch draft error: Failed to create Instagram account for user ${parsedUserId}:`, accError); // Error log
          throw new Error(
            `Failed to create Instagram account: ${accError instanceof Error ? accError.message : String(accError)}`,
          );
        }
      }
    }

    // Create each draft post
    const creationPromises = postsData.map(
      async (postData: any, index: number) => {
        try {
          // Parse the caption to extract tagged content if available
          // const captionText = postData.caption || "";
          // const parsedContent = parseTaggedContent(captionText);

          // Validate individual post data
          const validPostData = insertPostSchema.parse({
            userId: parsedUserId,
            instagramAccountId: accountId, // Use the determined account ID
            imageUrl: postData.imageUrl,
            caption: postData.caption || "",
            headline: postData.headline || "",
            // main_content: parsedContent.main_content,
            hashtags: postData.hashtags || "",
            scheduledFor: postData.scheduledFor
              ? new Date(postData.scheduledFor)
              : undefined,
            status: "draft",
          });
          const createdPost = await storage.createDraftPost(validPostData);
          console.log(
            `Batch draft: Successfully created post ID ${createdPost.id} (index ${index})`,
          ); // Info log
          return createdPost;
        } catch (postError) {
          console.error(
            `Batch draft error: Failed to create post at index ${index}:`,
            postError,
          ); // Error log for individual post
          return null; // Indicate failure for this post
        }
      },
    );

    const createdPosts = await Promise.all(creationPromises);
    const successfulPosts = createdPosts.filter((post) => post !== null);
    const failedCount = postsData.length - successfulPosts.length;
    console.log(
      `Batch draft complete for user ${parsedUserId}: ${successfulPosts.length} succeeded, ${failedCount} failed.`,
    ); // Info log

    res.status(200).json({
      success: true,
      posts: successfulPosts,
      totalCreated: successfulPosts.length,
      totalFailed: failedCount,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error saving batch of draft posts:", error); // General error log
    if (message.includes("Invalid ID parameter")) {
      res
        .status(400)
        .json({ success: false, error: "Invalid user ID format." });
    } else if (message.startsWith("Failed to create Instagram account")) {
      res.status(500).json({
        success: false,
        error: "Failed to ensure Instagram account exists",
        details: message,
      });
    } else if (error instanceof ZodError) {
      // This might catch validation errors for account creation if not handled earlier
      res.status(400).json({
        success: false,
        error: "Invalid data provided.",
        details: error.errors,
      });
    } else {
      res.status(500).json({
        success: false,
        error: "Failed to save batch of draft posts",
        details: message,
      });
    }
  }
});

// PUT update a draft post
router.put("/draft-posts/:postId", async (req: Request, res: Response) => {
  const { postId: postIdParam } = req.params;
  try {
    const postId = parseIdParam(postIdParam);
    const { caption, hashtags, scheduledFor } = req.body;

    console.log(`Attempting to update draft post ID: ${postId}`); // Info log

    // Check if the post exists first
    const post = await storage.getPost(postId);
    if (!post) {
      console.error(`Update draft error: Post not found for ID: ${postId}`); // Error log
      return res.status(404).json({ success: false, error: "Post not found" });
    }

    // Only allow updating drafts
    if (post.status !== "draft") {
      console.error(
        `Update draft error: Post ID ${postId} is not a draft (status: ${post.status}).`,
      ); // Error log
      return res
        .status(400)
        .json({ success: false, error: "Only draft posts can be updated." });
    }

    // Prepare update data - only include fields that are actually provided
    const updateData: Partial<InsertPost> = {};

    // Parse caption to extract tags if caption is being updated
    if (caption !== undefined) {
      updateData.caption = caption;

      // Extract tagged content from the new caption
      const parsedContent = parseTaggedContent(caption);
      updateData.headline = parsedContent.headline;

      // Only update hashtags from parsed content if no explicit hashtags provided
      if (hashtags === undefined && parsedContent.hashtags) {
        updateData.hashtags = parsedContent.hashtags;
      }
    }

    // Explicit hashtags override parsed ones
    if (hashtags !== undefined) updateData.hashtags = hashtags;

    // Allow clearing scheduled time by passing null or undefined
    if (scheduledFor !== undefined)
      updateData.scheduledFor = scheduledFor ? new Date(scheduledFor) : null;

    // Check if there's anything to update
    if (Object.keys(updateData).length === 0) {
      console.log(
        `Update draft info: No fields provided to update for post ID: ${postId}`,
      ); // Info log
      return res
        .status(400)
        .json({ success: false, error: "No fields provided to update." });
    }

    console.log(`Updating post ID: ${postId} with data:`, updateData); // Info log
    const updatedPost = await storage.updatePost(postId, updateData);
    console.log(`Successfully updated draft post ID: ${postId}`); // Info log

    res.status(200).json({ success: true, post: updatedPost });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error(
      `Error updating draft post with param "${postIdParam}":`,
      error,
    ); // Error log
    if (message === "Invalid ID parameter") {
      res
        .status(400)
        .json({ success: false, error: "Invalid post ID format." });
    } else {
      res.status(500).json({
        success: false,
        error: "Failed to update draft post",
        details: message,
      });
    }
  }
});

// DELETE a draft post
router.delete("/draft-posts/:postId", async (req: Request, res: Response) => {
  const { postId: postIdParam } = req.params;
  try {
    const postId = parseIdParam(postIdParam);
    console.log(`Attempting to delete draft post ID: ${postId}`); // Info log

    // Check if the post exists first
    const post = await storage.getPost(postId);
    if (!post) {
      // It's often acceptable for DELETE to be idempotent
      console.warn(
        `Delete draft warning: Post not found for ID: ${postId}. Returning success.`,
      ); // Warn log
      return res
        .status(200)
        .json({ success: true, message: "Post not found or already deleted." });
    }

    // Optionally, restrict deletion to only drafts
    // if (post.status !== 'draft') {
    //   console.error(`Delete draft error: Post ID ${postId} is not a draft.`); // Error log
    //   return res.status(400).json({ success: false, error: 'Only draft posts can be deleted.' });
    // }

    await storage.deletePost(postId); // This now also handles media deletion
    console.log(`Successfully deleted post ID: ${postId}`); // Info log

    res
      .status(200)
      .json({ success: true, message: "Post deleted successfully" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error(
      `Error deleting draft post with param "${postIdParam}":`,
      error,
    ); // Error log
    if (message === "Invalid ID parameter") {
      res
        .status(400)
        .json({ success: false, error: "Invalid post ID format." });
    } else {
      res.status(500).json({
        success: false,
        error: "Failed to delete draft post",
        details: message,
      });
    }
  }
});

// POST publish a single post by ID
router.post("/publish-post/:postId", async (req: Request, res: Response) => {
  const { postId: postIdParam } = req.params;
  try {
    const postId = parseIdParam(postIdParam);
    console.log(`Attempting to publish post ID: ${postId}`); // Info log

    // Get the post
    const post = await storage.getPost(postId);
    if (!post) {
      console.error(`Publish post error: Post not found for ID: ${postId}`); // Error log
      return res.status(404).json({ success: false, error: "Post not found" });
    }

    // Check if post is already published or in a final state
    if (post.status === "published" || post.status === "failed") {
      console.warn(
        `Publish post warning: Post ID ${postId} is already in status ${post.status}.`,
      ); // Warn log
      return res
        .status(400)
        .json({ success: false, error: `Post is already ${post.status}` });
    }

    //Get the instagram account
    const instagramAccount = await storage.getInstagramAccount(
      post.instagramAccountId,
    );
    if (!instagramAccount) {
      console.error(
        `Publish post error: Instagram Account not found: ${postId}`,
      ); // Error log
      return res
        .status(404)
        .json({ success: false, error: "Instagram Account not found" });
    }

    // Create a Instagram media Container
    const responseContainer = await fetch(
      `https://graph.instagram.com/v22.0/${instagramAccount.businessId}/media`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image_url: `${process.env.VITE_SERVER_URL}${post.imageUrl}`,
          caption: `${post.caption} ${post.hashtags}`,
          access_token: instagramAccount.accessToken,
        }),
      },
    );

    console.log(`\n`);
    console.log(`image_url : ${process.env.VITE_SERVER_URL}${post.imageUrl}`);
    console.log(`\n`);
    console.log(`caption : ${post.caption} ${post.hashtags}`);
    console.log(`\n`);
    console.log(`access_token : ${instagramAccount.accessToken}`);
    console.log(`\n`);

    if (!responseContainer.ok) throw new Error(`responseContainer not ok ${responseContainer.status}`);
    const resultContainer = await responseContainer.json();
    console.log(`resultContainer : ${JSON.stringify(resultContainer)}`);
    const containerId = resultContainer.id;
    // Publish the media Container
    const responsePublish = await fetch(
      `https://graph.instagram.com/v22.0/${instagramAccount.businessId}/media_publish`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creation_id: containerId,
          access_token: instagramAccount.accessToken,
        }),
      },
    );
    if (!responsePublish.ok) throw new Error("responsePublish not ok");
    const resultPublish = await responsePublish.json();
    console.log(`resultPublish : ${JSON.stringify(resultPublish)}`);
    // Update the post status to published
    const updatedPost = await storage.updatePostStatus(postId, "published");
    console.log(`Successfully marked post ID ${postId} as published in DB.`); // Info log
    res.status(200).json({ success: true, post: updatedPost });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error(`Error publishing post with param "${postIdParam}":`, error); // Error log
    if (message === "Invalid ID parameter") {
      res
        .status(400)
        .json({ success: false, error: "Invalid post ID format." });
    } else {
      // Attempt to set status back to 'failed' or original status if publishing fails
      // await storage.updatePostStatus(postId, "failed"); // Example
      res.status(500).json({
        success: false,
        error: "Failed to publish post",
        details: message,
      });
    }
  }
});

// POST publish all (queued/draft) posts for a user (Example: uses first user found)
router.post("/publish-all-posts", async (req: Request, res: Response) => {
  // TODO: This needs proper user identification (e.g., from auth middleware)
  // The current implementation is a placeholder/simplification.
  try {
    console.log(
      "Attempting to publish all posts (using first user - placeholder logic)",
    ); // Info log
    const users = await storage.getAllUsers();
    const user = users.length > 0 ? users[0] : null;

    if (!user) {
      console.error("Publish all error: No users found in the system."); // Error log
      return res
        .status(404)
        .json({ success: false, error: "No user found to publish posts for" });
    }

    console.log(`Publishing all posts for placeholder user ID: ${user.id}`); // Info log
    const posts = await storage.getPostsByUserId(user.id);

    if (!posts || posts.length === 0) {
      console.log(`Publish all info: No posts found for user ID: ${user.id}`); // Info log
      return res
        .status(404)
        .json({ success: false, error: "No posts found for this user" });
    }

    const publishablePosts = posts.filter(
      (p) => p.status === "draft" || p.status === "queued",
    );
    console.log(
      `Found ${publishablePosts.length} publishable posts for user ID: ${user.id}`,
    ); // Info log

    if (publishablePosts.length === 0) {
      return res.status(200).json({
        success: true,
        message: "No posts in draft or queued state to publish.",
        postsPublished: 0,
      });
    }

    // Update all publishable posts to published status
    const updatePromises = publishablePosts.map((post) =>
      storage.updatePostStatus(post.id, "published"),
    );
    const results = await Promise.allSettled(updatePromises);

    const successfulUpdates = results.filter(
      (r) => r.status === "fulfilled",
    ).length;
    const failedUpdates = results.filter((r) => r.status === "rejected").length;

    console.log(
      `Publish all complete for user ${user.id}: ${successfulUpdates} succeeded, ${failedUpdates} failed.`,
    ); // Info log

    // TODO: Implement actual batch Instagram API publishing logic here

    res.status(200).json({
      success: true,
      postsPublished: successfulUpdates,
      postsFailed: failedUpdates,
    });
  } catch (error) {
    console.error("Error in /api/publish-all-posts route:", error); // Error log
    res.status(500).json({
      success: false,
      error: "Failed to publish all posts",
      details: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

export default router;
