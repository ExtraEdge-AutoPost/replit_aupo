import { pgTable, text, serial, integer, boolean, varchar, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Base user model
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  fullName: varchar("full_name", { length: 255 }),
  email: varchar("email", { length: 255 }),
  password: varchar("password", { length: 255 }),
  profilePicture: varchar("profile_picture", { length: 1024 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Instagram account model
export const instagramAccounts = pgTable("instagram_accounts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  instagramName: varchar("instagram_name", { length: 255 }),
  instagramIdName: varchar("instagram_id_name", { length: 255 }),
  instagramIdCode: varchar("instagram_id_code", { length: 100 }),
  bio: text("bio"),
  profilePicture: varchar("profile_picture", { length: 1024 }),
  accessToken: varchar("access_token", { length: 1024 }),
  tokenRefresh: timestamp("token_refresh"),
  connectedAt: timestamp("connected_at").defaultNow().notNull(),
});

// Content template model
export const contentTemplates = pgTable("content_templates", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  imagePrompt: text("image_prompt"),
  captionPrompt: text("caption_prompt"),
  hashtagsPrompt: text("hashtags_prompt"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Shared prompt model
export const sharedPrompts = pgTable("shared_prompts", {
  id: serial("id").primaryKey(),
  promptText: text("prompt_text").notNull(),
  lastUpdatedBy: integer("last_updated_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Post status enum
export const postStatusEnum = pgEnum("post_status", ["draft", "queued", "processing", "published", "failed"]);

// Generated post model
export const posts = pgTable("posts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  instagramAccountId: integer("instagram_account_id").references(() => instagramAccounts.id, { onDelete: "cascade" }).notNull(),
  imageUrl: varchar("image_url", { length: 1024 }),
  caption: text("caption"),
  headline: text("headline"),
  main_content: text("main_content"),
  hashtags: text("hashtags"),
  status: postStatusEnum("status").default("draft").notNull(),
  scheduledFor: timestamp("scheduled_for"),
  publishedAt: timestamp("published_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Define relations
export const usersRelations = relations(users, ({ many }) => ({
  instagramAccounts: many(instagramAccounts),
  contentTemplates: many(contentTemplates),
  posts: many(posts),
  updatedPrompts: many(sharedPrompts, { relationName: "updatedBy" }),
}));

export const instagramAccountsRelations = relations(instagramAccounts, ({ one, many }) => ({
  user: one(users, {
    fields: [instagramAccounts.userId],
    references: [users.id],
  }),
  posts: many(posts),
}));

export const contentTemplatesRelations = relations(contentTemplates, ({ one }) => ({
  user: one(users, {
    fields: [contentTemplates.userId],
    references: [users.id],
  }),
}));

export const postsRelations = relations(posts, ({ one }) => ({
  user: one(users, {
    fields: [posts.userId],
    references: [users.id],
  }),
  instagramAccount: one(instagramAccounts, {
    fields: [posts.instagramAccountId],
    references: [instagramAccounts.id],
  }),
}));

export const sharedPromptsRelations = relations(sharedPrompts, ({ one }) => ({
  updatedBy: one(users, {
    fields: [sharedPrompts.lastUpdatedBy],
    references: [users.id],
  }),
}));

// User schema
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  fullName: true,
  email: true,
  password: true,
  profilePicture: true,
}).partial({
  fullName: true,
  profilePicture: true,
});

// Schema for inserting Instagram accounts
export const insertInstagramAccountSchema = createInsertSchema(instagramAccounts).pick({
  userId: true,
  instagramName: true,
  instagramIdName: true,
  instagramIdCode: true,
  bio: true,
  profilePicture: true,
  accessToken: true,
  tokenRefresh: true,
}).partial({
   instagramName: true,
    instagramIdName: true,
    instagramIdCode: true,
    bio: true,
    profilePicture: true,
    accessToken: true,
    tokenRefresh: true,
});

// Schema for inserting content templates
export const insertContentTemplateSchema = createInsertSchema(contentTemplates).pick({
  userId: true,
  name: true,
  description: true,
  imagePrompt: true,
  captionPrompt: true,
  hashtagsPrompt: true,
});

// Schema for inserting posts
export const insertPostSchema = createInsertSchema(posts).pick({
  userId: true,
  instagramAccountId: true,
  imageUrl: true,
  caption: true,
  headline: true,
  main_content: true,
  hashtags: true,
  status: true,
  scheduledFor: true,
});

// Schema for inserting shared prompts
export const insertSharedPromptSchema = createInsertSchema(sharedPrompts).pick({
  promptText: true,
  lastUpdatedBy: true,
});

// Export types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertInstagramAccount = z.infer<typeof insertInstagramAccountSchema>;
export type InstagramAccount = typeof instagramAccounts.$inferSelect;

export type InsertContentTemplate = z.infer<typeof insertContentTemplateSchema>;
export type ContentTemplate = typeof contentTemplates.$inferSelect;

export type InsertPost = z.infer<typeof insertPostSchema>;
export type Post = typeof posts.$inferSelect;

export type InsertSharedPrompt = z.infer<typeof insertSharedPromptSchema>;
export type SharedPrompt = typeof sharedPrompts.$inferSelect;
