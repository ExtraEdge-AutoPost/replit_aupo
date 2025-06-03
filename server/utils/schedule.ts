import { storage } from "../storage";

export async function uploadScheduledPost() {
  const scheduledPosts = await storage.getScheduledPosts();
}