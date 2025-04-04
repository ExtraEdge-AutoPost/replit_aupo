import { pgTable, text, serial, integer, boolean, varchar, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Base user model
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password"),  // Make password optional for OAuth logins
  fullName: varchar("full_name", { length: 255 }),
  email: varchar("email", { length: 255 }),
  profilePicture: varchar("profile_picture", { length: 1024 }),
  googleId: varchar("google_id", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Instagram account model
export const instagramAccounts = pgTable("instagram_accounts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  accountName: varchar("account_name", { length: 255 }).notNull(),
  accessToken: varchar("access_token", { length: 1024 }),
  accountType: varchar("account_type", { length: 100 }).default("business").notNull(),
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

// Post status enum
export const postStatusEnum = pgEnum("post_status", ["queued", "processing", "published", "failed"]);

// Generated post model
export const posts = pgTable("posts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  instagramAccountId: integer("instagram_account_id").references(() => instagramAccounts.id, { onDelete: "cascade" }).notNull(),
  imageUrl: varchar("image_url", { length: 1024 }),
  caption: text("caption"),
  hashtags: text("hashtags"),
  status: postStatusEnum("status").default("queued").notNull(),
  scheduledFor: timestamp("scheduled_for"),
  publishedAt: timestamp("published_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Define relations
export const usersRelations = relations(users, ({ many }) => ({
  instagramAccounts: many(instagramAccounts),
  contentTemplates: many(contentTemplates),
  posts: many(posts),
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

// Updated user schema for both regular and OAuth logins
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  fullName: true,
  email: true,
  profilePicture: true,
  googleId: true,
}).partial({
  password: true, // Make password optional for OAuth logins
  profilePicture: true,
  googleId: true,
});

// Schema for inserting Instagram accounts
export const insertInstagramAccountSchema = createInsertSchema(instagramAccounts).pick({
  userId: true,
  accountName: true,
  accessToken: true,
  accountType: true,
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
  hashtags: true,
  status: true,
  scheduledFor: true,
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
