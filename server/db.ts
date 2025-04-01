import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import * as schema from "@shared/schema";

// For migrations
const migrationClient = postgres(process.env.DATABASE_URL!, { max: 1 });

// For queries
const queryClient = postgres(process.env.DATABASE_URL!);
export const db = drizzle(queryClient, { schema });

// Run migrations programmatically
export async function runMigrations() {
  try {
    console.log("Running migrations...");
    await migrate(drizzle(migrationClient), { migrationsFolder: "./migrations" });
    console.log("Migrations complete!");
  } catch (error) {
    console.error("Migration failed:", error);
    throw error;
  }
}

// Initialize function to verify the database connection and create tables
export async function initializeDatabase() {
  try {
    // Attempt to connect and query
    // Simple test query
    const result = await db.select().from(schema.users).limit(1);
    console.log("Database connection successful");
    return true;
  } catch (error) {
    console.error("Database initialization failed:", error);
    throw error;
  }
}