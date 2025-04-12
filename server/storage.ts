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
  postStatusEnum,
  streakRewards,
  type StreakReward,
  type InsertStreakReward,
  userRewards,
  type UserReward,
  type InsertUserReward,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, lte, gte } from "drizzle-orm";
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
  
  // Posts operations
  getPost(id: number): Promise<Post | undefined>;
  getPostsByUserId(userId: number): Promise<Post[]>;
  getPostsByInstagramAccountId(accountId: number): Promise<Post[]>;
  getDraftPostsByUserId(userId: number): Promise<Post[]>;
  createPost(post: InsertPost): Promise<Post>;
  createDraftPost(post: InsertPost): Promise<Post>;
  updatePost(id: number, post: Partial<InsertPost>): Promise<Post>;
  updatePostStatus(id: number, status: "draft" | "queued" | "processing" | "published" | "failed"): Promise<Post>;
  deletePost(id: number): Promise<void>;
  
  // Streak operations
  updateUserStreak(userId: number): Promise<User>;
  resetUserStreak(userId: number): Promise<User>;
  
  // Rewards operations
  getAllStreakRewards(): Promise<StreakReward[]>;
  getStreakReward(id: number): Promise<StreakReward | undefined>;
  createStreakReward(reward: InsertStreakReward): Promise<StreakReward>;
  updateStreakReward(id: number, reward: Partial<InsertStreakReward>): Promise<StreakReward>;
  deleteStreakReward(id: number): Promise<void>;
  
  // User Rewards operations
  getUserRewards(userId: number): Promise<UserReward[]>;
  addUserReward(userReward: InsertUserReward): Promise<UserReward>;
  setUserRewardActive(id: number, isActive: boolean): Promise<UserReward>;
  checkAndUnlockRewards(userId: number): Promise<UserReward[]>;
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
  
  // Streak operations
  async updateUserStreak(userId: number): Promise<User> {
    // Get the current user data
    const user = await this.getUser(userId);
    if (!user) {
      throw new Error(`User with ID ${userId} not found`);
    }
    
    const today = new Date();
    let currentStreak = user.currentStreak || 0;
    let longestStreak = user.longestStreak || 0;
    
    // Check if the user has uploaded before
    if (user.lastUploadDate) {
      const lastUpload = new Date(user.lastUploadDate);
      
      // Calculate days between last upload and today
      const daysDiff = Math.floor(
        (today.getTime() - lastUpload.getTime()) / (1000 * 60 * 60 * 24)
      );
      
      // If it's the next day, increment streak
      if (daysDiff === 1) {
        currentStreak += 1;
      }
      // If it's the same day, don't update streak
      else if (daysDiff === 0) {
        // No changes to streak
      }
      // If more than one day has passed, reset streak to 1
      else {
        currentStreak = 1;
      }
    } else {
      // First upload ever
      currentStreak = 1;
    }
    
    // Update longest streak if current streak is longer
    if (currentStreak > longestStreak) {
      longestStreak = currentStreak;
    }
    
    // Update user with new streak information
    const [updatedUser] = await db
      .update(users)
      .set({
        currentStreak,
        longestStreak,
        lastUploadDate: today,
      })
      .where(eq(users.id, userId))
      .returning();
      
    // Check and unlock any rewards the user might have earned
    await this.checkAndUnlockRewards(userId);
      
    return updatedUser;
  }
  
  async resetUserStreak(userId: number): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set({
        currentStreak: 0,
        lastUploadDate: null,
      })
      .where(eq(users.id, userId))
      .returning();
      
    return updatedUser;
  }
  
  // Rewards operations
  async getAllStreakRewards(): Promise<StreakReward[]> {
    return await db.select().from(streakRewards);
  }
  
  async getStreakReward(id: number): Promise<StreakReward | undefined> {
    const [reward] = await db.select().from(streakRewards).where(eq(streakRewards.id, id));
    return reward;
  }
  
  async createStreakReward(reward: InsertStreakReward): Promise<StreakReward> {
    const [newReward] = await db.insert(streakRewards).values(reward).returning();
    return newReward;
  }
  
  async updateStreakReward(id: number, reward: Partial<InsertStreakReward>): Promise<StreakReward> {
    const [updatedReward] = await db
      .update(streakRewards)
      .set(reward)
      .where(eq(streakRewards.id, id))
      .returning();
    return updatedReward;
  }
  
  async deleteStreakReward(id: number): Promise<void> {
    await db.delete(streakRewards).where(eq(streakRewards.id, id));
  }
  
  // User Rewards operations
  async getUserRewards(userId: number): Promise<UserReward[]> {
    return await db.select().from(userRewards).where(eq(userRewards.userId, userId));
  }
  
  async addUserReward(userReward: InsertUserReward): Promise<UserReward> {
    const [newUserReward] = await db.insert(userRewards).values(userReward).returning();
    return newUserReward;
  }
  
  async setUserRewardActive(id: number, isActive: boolean): Promise<UserReward> {
    const [updatedUserReward] = await db
      .update(userRewards)
      .set({ isActive })
      .where(eq(userRewards.id, id))
      .returning();
    return updatedUserReward;
  }
  
  async checkAndUnlockRewards(userId: number): Promise<UserReward[]> {
    // Get the user to check their current streak
    const user = await this.getUser(userId);
    if (!user) {
      throw new Error(`User with ID ${userId} not found`);
    }
    
    // Get all rewards that require a streak less than or equal to the user's current streak
    const availableRewards = await db
      .select()
      .from(streakRewards)
      .where(lte(streakRewards.streakRequired, user.currentStreak));
    
    // Get all rewards the user already has
    const userExistingRewards = await this.getUserRewards(userId);
    const existingRewardIds = userExistingRewards.map(r => r.rewardId);
    
    // Filter out rewards the user already has
    const newRewards = availableRewards.filter(
      reward => !existingRewardIds.includes(reward.id)
    );
    
    // Add new rewards to the user
    const unlockedRewards: UserReward[] = [];
    
    for (const reward of newRewards) {
      const newUserReward = await this.addUserReward({
        userId,
        rewardId: reward.id,
        isActive: false
      });
      
      unlockedRewards.push(newUserReward);
      
      // Increment the user's reward count
      await db
        .update(users)
        .set({ 
          streakRewards: (user.streakRewards || 0) + 1 
        })
        .where(eq(users.id, userId));
    }
    
    return unlockedRewards;
  }
}

export const storage = new DatabaseStorage();
