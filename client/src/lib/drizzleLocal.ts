import { drizzle } from 'drizzle-orm/sqlite-proxy';
import * as schema from '@shared/schema';

// SQLite database using localStorage as storage
class LocalStorageDB {
  private dbName = 'social_media_app_db';
  
  private getTable(tableName: string): any[] {
    const data = localStorage.getItem(`${this.dbName}_${tableName}`);
    return data ? JSON.parse(data) : [];
  }
  
  private setTable(tableName: string, data: any[]): void {
    localStorage.setItem(`${this.dbName}_${tableName}`, JSON.stringify(data));
  }
  
  private generateId(): number {
    return Date.now() + Math.floor(Math.random() * 1000);
  }
  
  // Users operations
  getAllUsers(): any[] {
    return this.getTable('users');
  }
  
  getUser(id: number): any | undefined {
    const users = this.getTable('users');
    return users.find(user => user.id === id);
  }
  
  createUser(userData: any): any {
    const users = this.getTable('users');
    const newUser = { ...userData, id: this.generateId(), createdAt: new Date().toISOString() };
    users.push(newUser);
    this.setTable('users', users);
    return newUser;
  }
  
  updateUser(id: number, userData: any): any {
    const users = this.getTable('users');
    const index = users.findIndex(user => user.id === id);
    if (index !== -1) {
      users[index] = { ...users[index], ...userData, updatedAt: new Date().toISOString() };
      this.setTable('users', users);
      return users[index];
    }
    throw new Error('User not found');
  }
  
  deleteUser(id: number): void {
    const users = this.getTable('users');
    const filteredUsers = users.filter(user => user.id !== id);
    this.setTable('users', filteredUsers);
  }
  
  // Posts operations
  getAllPosts(): any[] {
    return this.getTable('posts');
  }
  
  getPost(id: number): any | undefined {
    const posts = this.getTable('posts');
    return posts.find(post => post.id === id);
  }
  
  getPostsByUserId(userId: number): any[] {
    const posts = this.getTable('posts');
    return posts.filter(post => post.userId === userId);
  }
  
  getDraftPostsByUserId(userId: number): any[] {
    const posts = this.getTable('posts');
    return posts.filter(post => post.userId === userId && post.status === 'draft');
  }
  
  createPost(postData: any): any {
    const posts = this.getTable('posts');
    const newPost = { 
      ...postData, 
      id: this.generateId(), 
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    posts.push(newPost);
    this.setTable('posts', posts);
    return newPost;
  }
  
  updatePost(id: number, postData: any): any {
    const posts = this.getTable('posts');
    const index = posts.findIndex(post => post.id === id);
    if (index !== -1) {
      posts[index] = { ...posts[index], ...postData, updatedAt: new Date().toISOString() };
      this.setTable('posts', posts);
      return posts[index];
    }
    throw new Error('Post not found');
  }
  
  deletePost(id: number): void {
    const posts = this.getTable('posts');
    const filteredPosts = posts.filter(post => post.id !== id);
    this.setTable('posts', filteredPosts);
  }
  
  // Instagram accounts operations
  getInstagramAccountsByUserId(userId: number): any[] {
    const accounts = this.getTable('instagram_accounts');
    return accounts.filter(account => account.userId === userId);
  }
  
  createInstagramAccount(accountData: any): any {
    const accounts = this.getTable('instagram_accounts');
    const newAccount = { 
      ...accountData, 
      id: this.generateId(),
      createdAt: new Date().toISOString()
    };
    accounts.push(newAccount);
    this.setTable('instagram_accounts', accounts);
    return newAccount;
  }
  
  updateInstagramAccount(id: number, accountData: any): any {
    const accounts = this.getTable('instagram_accounts');
    const index = accounts.findIndex(account => account.id === id);
    if (index !== -1) {
      accounts[index] = { ...accounts[index], ...accountData, updatedAt: new Date().toISOString() };
      this.setTable('instagram_accounts', accounts);
      return accounts[index];
    }
    throw new Error('Instagram account not found');
  }
  
  // Shared prompts operations
  getSharedPrompt(): any | undefined {
    const prompts = this.getTable('shared_prompts');
    return prompts[0]; // Assuming single shared prompt
  }
  
  createOrUpdateSharedPrompt(promptData: any): any {
    const prompts = this.getTable('shared_prompts');
    const existingPrompt = prompts[0];
    
    if (existingPrompt) {
      prompts[0] = { 
        ...existingPrompt, 
        ...promptData, 
        updatedAt: new Date().toISOString() 
      };
    } else {
      prompts.push({ 
        ...promptData, 
        id: this.generateId(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }
    
    this.setTable('shared_prompts', prompts);
    return prompts[0];
  }
  
  // Clear all data
  clearAll(): void {
    const keys = Object.keys(localStorage).filter(key => key.startsWith(this.dbName));
    keys.forEach(key => localStorage.removeItem(key));
  }
}

export const localDB = new LocalStorageDB();

// Mock SQL executor for Drizzle
async function sqlExecutor(sql: string, params: any[], method: string) {
  console.log('Local SQL:', sql, params, method);
  
  // Handle basic SELECT queries
  if (sql.includes('SELECT') && sql.includes('users')) {
    if (sql.includes('WHERE')) {
      // Extract ID from WHERE clause
      const idMatch = sql.match(/id\s*=\s*\$1/);
      if (idMatch && params[0]) {
        return { rows: [localDB.getUser(params[0])].filter(Boolean) };
      }
    }
    return { rows: localDB.getAllUsers() };
  }
  
  if (sql.includes('SELECT') && sql.includes('posts')) {
    if (sql.includes('userId')) {
      const userIdMatch = sql.match(/userId\s*=\s*\$1/);
      if (userIdMatch && params[0]) {
        return { rows: localDB.getPostsByUserId(params[0]) };
      }
    }
    if (sql.includes('status') && sql.includes('draft')) {
      const userIdMatch = sql.match(/userId\s*=\s*\$(\d+)/);
      if (userIdMatch && params[parseInt(userIdMatch[1]) - 1]) {
        return { rows: localDB.getDraftPostsByUserId(params[parseInt(userIdMatch[1]) - 1]) };
      }
    }
    return { rows: localDB.getAllPosts() };
  }
  
  // Handle INSERT queries
  if (sql.includes('INSERT') && sql.includes('users')) {
    const userData = {
      username: params[0],
      email: params[1],
      password: params[2]
    };
    return { rows: [localDB.createUser(userData)] };
  }
  
  if (sql.includes('INSERT') && sql.includes('posts')) {
    const postData = {
      userId: params[0],
      caption: params[1],
      headline: params[2],
      main_content: params[3],
      hashtags: params[4],
      mediaUrl: params[5],
      status: params[6] || 'draft'
    };
    return { rows: [localDB.createPost(postData)] };
  }
  
  // Handle UPDATE queries
  if (sql.includes('UPDATE') && sql.includes('posts')) {
    const postId = params[params.length - 1]; // Assuming ID is last parameter
    const updateData = {
      caption: params[0],
      headline: params[1],
      main_content: params[2],
      hashtags: params[3]
    };
    return { rows: [localDB.updatePost(postId, updateData)] };
  }
  
  // Handle DELETE queries
  if (sql.includes('DELETE') && sql.includes('posts')) {
    const postId = params[0];
    localDB.deletePost(postId);
    return { rows: [] };
  }
  
  return { rows: [] };
}

export const localDrizzle = drizzle(sqlExecutor, { schema });