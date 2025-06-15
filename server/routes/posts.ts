import { Router, Request, Response } from "express";
import { storage } from "../storage";
import { uploadScheduledPost } from "../utils/schedule";
import {
  insertPostSchema,
  insertInstagramAccountSchema,
  type InsertPost,
} from "../../shared/schema";
import { ZodError } from "zod";

type Post = {
  imageUrl: string;
  caption: string;
  hashtags: string;
}

const router = Router();

// Helper function to parse ID from request params
const parseIdParam = (param: string): number => {
  const id = parseInt(param, 10);
  if (isNaN(id)) {
    throw new Error("Invalid ID parameter");
  }
  return id;
};

// 인스타에 포스팅을 여러개 올릴때 약간의 지연 시간 생성
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

//포스팅 미디어 생성 (인스타 업데이트전 이미지를 가상의 컨테이너에 넣음 : 인스타 강요사항)
async function createMediaContainer(post:Post, instagramBusinessId:string, accessToken:string):Promise<string> {
  console.log(`createMediaContainer post : ${JSON.stringify(post)}`);
  const url = `https://graph.instagram.com/${process.env.VITE_INSTAGRAM_API_VERSION}/${instagramBusinessId}/media`;
  const payload = {
    image_url: `${process.env.VITE_SERVER_URL}${post.imageUrl}`,
    caption: `${post.caption} ${post.hashtags}`,
    access_token: accessToken,
  }
  console.log(`createMediaContainer payload : ${JSON.stringify(payload)}`);
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error(`responseContainer not ok ${response.status}`);
  const result = await response.json();
  console.log(`createMediaContainer resultContainer : ${JSON.stringify(result)}`);
  return result.id;
}

//포스팅 미디어 게시 요청
async function publishMediaContainer(containerId:string, instagramBusinessId:string, accessToken:string, maxRetries = 3, delayMs= 3000):Promise<any> {
  const url = `https://graph.instagram.com/${process.env.VITE_INSTAGRAM_API_VERSION}/${instagramBusinessId}/media_publish`;
  for(let attempt = 1; attempt < maxRetries; attempt++) {
    if(attempt > 1) await delay(delayMs);
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        creation_id: containerId,
        access_token: accessToken,
      })
    });
    if (response.ok) {
      const result = await response.json();
      console.log(`publishMediaContainer result : ${JSON.stringify(result)}`);
      return result;
    }
  }
  console.error(`Failed to publish media container after ${maxRetries} attempts`);
  throw new Error("Failed to publish media container after multiple attempts");
}

//싱글 포스트 처리
async function publishPost(post:Post, instagramBusinessId:string, accessToken:string, index = 1):Promise<any> {
  const mediaContainerId = await createMediaContainer(post, instagramBusinessId, accessToken);
  console.log(`mediaContainerId : ${mediaContainerId}`);
  if(!mediaContainerId) throw new Error(`mediaContainerId not found ${mediaContainerId}`);
  const resultPublish = await publishMediaContainer(mediaContainerId, instagramBusinessId, accessToken);
  if(!resultPublish.id) throw new Error(`resultPublish.id not found ${resultPublish}`);
  return resultPublish;
}

//인스타 업데이트 후 DB post 정보 업데이트
async function updatePostData(postId:number):Promise<any> {
  const updateData: Partial<InsertPost> = {};
  updateData.status = 'published';
  updateData.publishedAt = new Date();
  return await storage.updatePost(postId, updateData);
}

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

// POST create multiple draft posts
router.post("/draft-posts/batch", async (req: Request, res: Response) => {
  const { userId, instagramAccountName, instagramBusinessName, instagramBio, posts: postsData } = req.body;
  let accountId:number | null = null;
  let instagramConnected = false;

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
    
    // Check if the user exists
    const user = await storage.getUser(parsedUserId);
    if (!user) {
      console.error(
        `Batch draft error: User not found for ID: ${parsedUserId}`,
      ); // Error log
      return res.status(404).json({ success: false, error: "User not found" });
    }

    const accounts = await storage.getInstagramAccountsByUserId(parsedUserId);
    if (accounts && accounts.length > 0) {
      accountId = accounts[0].id;
      instagramConnected = accounts[0].tokenRefresh ? true : false;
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
        instagramConnected = newAccount.tokenRefresh ? true : false;
        console.log(`Created and using new Instagram account ID: ${accountId}`); // Info log
        console.log(`newAccount: ${JSON.stringify(newAccount)}`);
      } catch (accError) {
        console.error(`Batch draft error: Failed to create Instagram account for user ${parsedUserId}:`, accError); // Error log
        throw new Error(
          `Failed to create Instagram account: ${accError instanceof Error ? accError.message : String(accError)}`,
        );
      }
    }

    // 포스팅 스케쥴을 얻기위해 유저 포스팅의 최근 예약 날짜를 얻어옴
    const scheduledPosts = await storage.getDraftPostsLatestScheduledFor(parsedUserId);
    console.log(`scheduledPosts: ${JSON.stringify(scheduledPosts)}`);
    let latestScheduledFor = scheduledPosts.length > 0 ? new Date(`${scheduledPosts[0].scheduledFor}`) : new Date();
    console.log(`latestScheduledFor 1: ${latestScheduledFor}`);
    // 포스팅 스케쥴이 이미 지난 날짜라면 오늘 날짜로 대체
    if(latestScheduledFor < new Date()) latestScheduledFor = new Date();
     console.log(`latestScheduledFor 2: ${latestScheduledFor}`);

    // Create each draft post
    const creationPromises = postsData.map(
      async (postData: any, index: number) => {
        try {
          const scheduledFor = latestScheduledFor.setDate(latestScheduledFor.getDate() + 2 * (index + 1));
          console.log(`scheduledFor: ${scheduledFor}`);
          const validPostData = insertPostSchema.parse({
            userId: parsedUserId,
            instagramAccountId: accountId, // Use the determined account ID
            imageUrl: postData.imageUrl,
            scheduledFor: instagramConnected ? new Date(scheduledFor) : null, //인스타 계정 연결되어 있으면 스케쥴 할당 그렇지 않으면 null;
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
    const { headline, caption, hashtags, scheduledFor } = req.body;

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

    // Explicit data override parsed ones
    if (headline !== undefined) updateData.headline = headline;
    if (caption !== undefined) updateData.caption = caption;
    if (hashtags !== undefined) updateData.hashtags = hashtags;
    if (scheduledFor !== undefined) updateData.scheduledFor = new Date(scheduledFor);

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
    const postData:Post = {imageUrl: post.imageUrl ?? '', caption: post.caption ?? '', hashtags: post.hashtags ?? ''};
    await publishPost(postData, instagramAccount.businessId!, instagramAccount.accessToken!);
    const updatedPost = await updatePostData(postId);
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
  try {
    const {userId} = req.body;
    const posts = await storage.getDraftPostsByUserId(userId);
    if (!posts || posts.length === 0) {
      return res.json({ success: false, error: "No posts found for this user" });
    }
    const instagramAccount = await storage.getInstagramAccountsByUserId(userId);
    if (!instagramAccount || instagramAccount.length === 0) {
      return res.json({ success: false, error: "No instagram account found for this user" });
    }
    const instagramBusinessId = instagramAccount[0].businessId;
    const instagramAccessToken = instagramAccount[0].accessToken;
    
    const publishTask = posts.map((post, index) => {
      const postData:Post = {
        imageUrl: post.imageUrl ?? '', 
        caption: post.caption ?? '', 
        hashtags: post.hashtags ?? '',
      };
      return publishPost(postData, instagramBusinessId!, instagramAccessToken!, index);
    });
    const publishResults = await Promise.allSettled(publishTask);
    
    const updatePostTask = posts.map((posts, index) => {
      const postId = posts.id;
      const result = publishResults[index];
      if (result.status === "fulfilled" && result.value.id) {
        return updatePostData(postId);
      }
    });
    const updatePostResults = await Promise.allSettled(updatePostTask);
    const published = updatePostResults.map(r => {
      if(r.status === 'fulfilled') return r.value;
    });
    res.json({
      success: true, 
      published: published,
    });
  } catch (error) {
    res.json({
      success: false,
      error: `Failed to publish all posts : ${error}`,
    });
  }
});

router.get("/scheduled-posts", async (req: Request, res: Response) =>{
  try {
    const result = await uploadScheduledPost();
    res.json({
      success: true,
      result: result,
    });
  } catch(error) {
    res.json({
      success: false,
      error: `Failed to get scheduled posts : ${error}`,
    });
  }
});

export default router;
