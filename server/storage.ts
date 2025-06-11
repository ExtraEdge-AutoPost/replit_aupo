import { 
  users, 
  type User, 
  type InsertUser,
  instagramAccounts,
  type InstagramAccount,
  type InsertInstagramAccount,
  contentTemplates,
  type ContentTemplate,
  type InsertContentTemplate,
  posts,
  type Post,
  type InsertPost,
  sharedPrompts,
  type SharedPrompt,
  type InsertSharedPrompt,
  postStatusEnum,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, lte, gte, desc, not, isNull } from "drizzle-orm";
import { deleteMediaFile } from "./utils/image-processor";

export interface IStorage {
  // User operations
  getAllUsers(): Promise<User[]>;
  getUser(id: number): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, user: Partial<InsertUser>): Promise<User>;
  deleteUser(id: number): Promise<void>;
  
  // Instagram Account operations
  getInstagramAccount(id: number): Promise<InstagramAccount | undefined>;
  getInstagramAccountsByUserId(userId: number): Promise<InstagramAccount[]>;
  createInstagramAccount(account: InsertInstagramAccount): Promise<InstagramAccount>;
  updateInstagramAccount(id: number, account: Partial<InsertInstagramAccount>): Promise<InstagramAccount>;
  deleteInstagramAccount(id: number): Promise<void>;
  
  // Content Templates operations
  getContentTemplate(id: number): Promise<ContentTemplate | undefined>;
  getContentTemplatesByUserId(userId: number): Promise<ContentTemplate[]>;
  createContentTemplate(template: InsertContentTemplate): Promise<ContentTemplate>;
  updateContentTemplate(id: number, template: Partial<InsertContentTemplate>): Promise<ContentTemplate>;
  deleteContentTemplate(id: number): Promise<void>;
  
  // Shared Prompts operations
  getSharedPrompt(): Promise<SharedPrompt | undefined>;
  createOrUpdateSharedPrompt(prompt: InsertSharedPrompt): Promise<SharedPrompt>;
  
  // Posts operations
  getPost(id: number): Promise<Post | undefined>;
  getScheduledPosts(): Promise<Post[]>;
  getDraftPostsLatestScheduledFor(userId: number): Promise<Post[]>;
  getPostsByUserId(userId: number): Promise<Post[]>;
  getPostsByInstagramAccountId(accountId: number): Promise<Post[]>;
  getDraftPostsByUserId(userId: number): Promise<Post[]>;
  createPost(post: InsertPost): Promise<Post>;
  createDraftPost(post: InsertPost): Promise<Post>;
  updatePost(id: number, post: Partial<InsertPost>): Promise<Post>;
  updatePostStatus(id: number, status: "draft" | "queued" | "processing" | "published" | "failed"): Promise<Post>;
  deletePost(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }
  
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }
  
  async updateUser(id: number, userData: Partial<InsertUser>): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set(userData)
      .where(eq(users.id, id))
      .returning();
    return updatedUser;
  }
  
  async deleteUser(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }
  
  // Instagram Account operations
  async getInstagramAccount(id: number): Promise<InstagramAccount | undefined> {
    const [account] = await db.select().from(instagramAccounts).where(eq(instagramAccounts.id, id));
    return account;
  }
  
  async getInstagramAccountsByUserId(userId: number): Promise<InstagramAccount[]> {
    return await db.select().from(instagramAccounts).where(eq(instagramAccounts.userId, userId));
  }
  
  async createInstagramAccount(account: InsertInstagramAccount): Promise<InstagramAccount> {
    const [newAccount] = await db.insert(instagramAccounts).values(account).returning();
    return newAccount;
  }
  
  async updateInstagramAccount(id: number, account: Partial<InsertInstagramAccount>): Promise<InstagramAccount> {
    const [updatedAccount] = await db
      .update(instagramAccounts)
      .set(account)
      .where(eq(instagramAccounts.id, id))
      .returning();
    return updatedAccount;
  }
  
  async deleteInstagramAccount(id: number): Promise<void> {
    await db.delete(instagramAccounts).where(eq(instagramAccounts.id, id));
  }
  
  // Content Templates operations
  async getContentTemplate(id: number): Promise<ContentTemplate | undefined> {
    const [template] = await db.select().from(contentTemplates).where(eq(contentTemplates.id, id));
    return template;
  }
  
  async getContentTemplatesByUserId(userId: number): Promise<ContentTemplate[]> {
    return await db.select().from(contentTemplates).where(eq(contentTemplates.userId, userId));
  }
  
  async createContentTemplate(template: InsertContentTemplate): Promise<ContentTemplate> {
    const [newTemplate] = await db.insert(contentTemplates).values(template).returning();
    return newTemplate;
  }
  
  async updateContentTemplate(id: number, template: Partial<InsertContentTemplate>): Promise<ContentTemplate> {
    const [updatedTemplate] = await db
      .update(contentTemplates)
      .set(template)
      .where(eq(contentTemplates.id, id))
      .returning();
    return updatedTemplate;
  }
  
  async deleteContentTemplate(id: number): Promise<void> {
    await db.delete(contentTemplates).where(eq(contentTemplates.id, id));
  }
  
  // Shared Prompts operations
  async getSharedPrompt(): Promise<SharedPrompt | undefined> {
    // Get the most recently created/updated shared prompt
    const [prompt] = await db.select()
      .from(sharedPrompts)
      .orderBy(desc(sharedPrompts.updatedAt))
      .limit(1);
    return prompt;
  }
  
  async createOrUpdateSharedPrompt(prompt: InsertSharedPrompt): Promise<SharedPrompt> {
    // Check if we have any prompt already
    const existingPrompt = await this.getSharedPrompt();
    
    if (existingPrompt) {
      // Update the existing prompt
      const [updatedPrompt] = await db
        .update(sharedPrompts)
        .set({
          promptText: prompt.promptText,
          lastUpdatedBy: prompt.lastUpdatedBy,
          updatedAt: new Date()
        })
        .where(eq(sharedPrompts.id, existingPrompt.id))
        .returning();
      return updatedPrompt;
    } else {
      // Create a new prompt
      const [newPrompt] = await db
        .insert(sharedPrompts)
        .values(prompt)
        .returning();
      return newPrompt;
    }
  }
  
  // Posts operations
  async getPost(id: number): Promise<Post | undefined> {
    const [post] = await db.select().from(posts).where(eq(posts.id, id));
    return post;
  }
  
  async getPostsByUserId(userId: number): Promise<Post[]> {
    return await db.select().from(posts).where(eq(posts.userId, userId));
  }
  
  async getPostsByInstagramAccountId(accountId: number): Promise<Post[]> {
    return await db.select().from(posts).where(eq(posts.instagramAccountId, accountId));
  }
  
  async getDraftPostsByUserId(userId: number): Promise<Post[]> {
    return await db.select()
      .from(posts)
      .where(and(
        eq(posts.userId, userId),
        eq(posts.status, "draft")
      ));
  }

  async getDraftPostsLatestScheduledFor(userId: number): Promise<Post[]> {
    return await db.select()
      .from(posts)
      .where(and(
        eq(posts.userId, userId),
        eq(posts.status, "draft"),
      ))
      .orderBy(desc(posts.scheduledFor))
      .limit(1);
  }

  async getScheduledPosts(): Promise<any[]> {
    return await db.select({
      id: posts.id,
      imageUrl: posts.imageUrl,
      caption: posts.caption,
      hashtags: posts.hashtags,
      businessId: instagramAccounts.businessId,
      accessToken: instagramAccounts.accessToken
    })
      .from(posts)
      .innerJoin(instagramAccounts, eq(posts.instagramAccountId, instagramAccounts.id))
      .where(and(
        eq(posts.status, "draft"),
        not(isNull(posts.scheduledFor)),
        lte(posts.scheduledFor, new Date())
      ));
  }
  
  async createPost(post: InsertPost): Promise<Post> {
    const [newPost] = await db.insert(posts).values(post).returning();
    return newPost;
  }
  
  async createDraftPost(post: InsertPost): Promise<Post> {
    // Make a copy of the post data and set the status to draft
    const postData: InsertPost = { ...post };
    postData.status = "draft";
    
    const [newPost] = await db.insert(posts).values(postData).returning();
    return newPost;
  }
  
  async updatePost(id: number, post: Partial<InsertPost>): Promise<Post> {
    const [updatedPost] = await db
      .update(posts)
      .set(post)
      .where(eq(posts.id, id))
      .returning();
    return updatedPost;
  }
  
  async updatePostStatus(id: number, status: "draft" | "queued" | "processing" | "published" | "failed"): Promise<Post> {
    const [updatedPost] = await db
      .update(posts)
      .set({ status })
      .where(eq(posts.id, id))
      .returning();
    return updatedPost;
  }
  
  async deletePost(id: number): Promise<void> {
    // First get the post to get the image URL
    const post = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
    if (post.length > 0 && post[0].imageUrl) {
      // Delete the media file
      await deleteMediaFile(post[0].imageUrl);
    }
    // Delete the post from database
    await db.delete(posts).where(eq(posts.id, id));
  }
}

export const storage = new DatabaseStorage();
