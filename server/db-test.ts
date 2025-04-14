import 'dotenv/config';
import { initializeDatabase, db } from './db';
import * as schema from "@shared/schema";

async function testDatabaseConnection() {
  try {
    console.log("Starting database connection test");
    
    // Test 1: Initialize database connection
    console.log("Test 1: Initializing database connection");
    await initializeDatabase();
    console.log("✅ Test 1 passed: Database connection initialized");
    
    // Test 2: Query users table
    console.log("Test 2: Querying users table");
    const users = await db.select().from(schema.users).limit(5);
    console.log(`✅ Test 2 passed: Users table queried successfully (${users.length} users found)`);
    
    // Test 3: Query instagram accounts table
    console.log("Test 3: Querying instagram_accounts table");
    const accounts = await db.select().from(schema.instagramAccounts).limit(5);
    console.log(`✅ Test 3 passed: Instagram accounts table queried successfully (${accounts.length} accounts found)`);
    
    // Test 4: Query posts table
    console.log("Test 4: Querying posts table");
    const posts = await db.select().from(schema.posts).limit(5);
    console.log(`✅ Test 4 passed: Posts table queried successfully (${posts.length} posts found)`);
    
    console.log("All database tests passed successfully!");
  } catch (error) {
    console.error("❌ Database test failed:", error);
    process.exit(1);
  }
}

// Run the test
testDatabaseConnection();