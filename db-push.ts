import 'dotenv/config';
import { runMigrations } from "./server/db";

async function dbPush() {
  try {
    console.log("Pushing database schema changes...");
    console.log("Using DATABASE_URL:", process.env.DATABASE_URL);
    await runMigrations();
    console.log("Database schema updated successfully!");
    process.exit(0);
  } catch (error) {
    console.error("Failed to update database schema:", error);
    process.exit(1);
  }
}

dbPush();