import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import * as schema from "@shared/schema";

// Log the database URL with the username part censored for security
console.log("Database URL check:", 
  process.env.DATABASE_URL ? 
    process.env.DATABASE_URL.replace(/postgres:\/\/([^:@]+)(.*)/, 'postgres://****$2') : 
    "DATABASE_URL is not defined"
);

// Fix database URL if necessary - this is a workaround for the "database macbook does not exist" error
const dbUrl = process.env.DATABASE_URL?.includes('autopo') 
  ? process.env.DATABASE_URL 
  : 'postgres://macbook@localhost:5432/autopo';

// For migrations
const migrationClient = postgres(dbUrl, { max: 1 });

// For queries
const queryClient = postgres(dbUrl);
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
    // Simple test query that doesn't depend on tables existing yet
    console.log("Testing database connection...");
    await queryClient`SELECT 1`;
    console.log("Database connection successful");
    
    try {
      // Try to query users table, but don't fail if it doesn't exist yet
      const result = await db.select().from(schema.users).limit(1);
      console.log("Users table queried successfully");
    } catch (err) {
      console.log("Note: Couldn't query users table, but connection is working");
    }
    
    return true;
  } catch (error) {
    console.error("Database initialization failed:", error);
    throw error;
  }
}