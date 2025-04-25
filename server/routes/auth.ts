import { Router, Request, Response } from "express";
import { storage } from "../storage";
import { insertUserSchema } from "../../shared/schema";
import { ZodError } from "zod";
import jwt from 'jsonwebtoken'; // Import jsonwebtoken

// Load JWT secret from environment
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('FATAL ERROR: JWT_SECRET is not defined in environment variables.');
  process.exit(1); // Exit if secret is not set
}

const router = Router();

// POST /api/login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      console.error("Login error: Email or password missing."); // Error log
      return res.status(400).json({ success: false, error: 'Email and password are required' });
    }
    
    console.log(`Attempting login for email: ${email}`); // Info log

    // Find user by email (case-insensitive search might be better in production)
    const users = await storage.getAllUsers(); // Inefficient for many users, better to query by email directly
    const user = users.find(u => u.email?.toLowerCase() === email.toLowerCase());
    
    if (!user) {
      console.warn(`Login failure: No user found for email: ${email}`); // Warn log
      return res.status(401).json({ success: false, error: 'Invalid email or password' }); // Generic error
    }
    
    // --- Password Verification Placeholder --- //
    // TODO: Replace this with actual password hashing and comparison (e.g., using bcrypt)
    // Example: const isMatch = await bcrypt.compare(password, user.password);
    const isMatch = user.password === password; // Placeholder comparison
    // --- End Placeholder --- //

    if (!isMatch) {
      console.warn(`Login failure: Incorrect password for email: ${email}`); // Warn log
      return res.status(401).json({ success: false, error: 'Invalid email or password' }); // Generic error
    }
    
    // Exclude password from the returned user object
    const { password: _, ...userWithoutPassword } = user;
    console.log(`Login successful for user ID: ${user.id}`); // Info log

    // --- Generate JWT --- //
    const tokenPayload = { userId: user.id, email: user.email };
    // Set token expiration (e.g., 1 hour) - adjust as needed
    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '1h' });
    // --- End JWT Generation --- //

    // Return user info and the token
    res.status(200).json({
      success: true,
      user: userWithoutPassword,
      token: token // <<< Include the token in the response
    });

  } catch (error) {
    console.error('Login error:', error); // Error log
    res.status(500).json({ 
      success: false,
      error: 'An error occurred during login',
      details: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

// POST /api/signup
router.post('/signup', async (req: Request, res: Response) => {
  try {
    const { email, password, username, fullName, profilePicture } = req.body;
    
    // Basic validation
    if (!email || !password) {
      console.error("Signup error: Email or password missing."); // Error log
      return res.status(400).json({ success: false, error: 'Email and password are required' });
    }
    
    console.log(`Attempting signup for email: ${email}`); // Info log

    // Check if user already exists (case-insensitive)
    // TODO: This is inefficient. Add a dedicated storage method like `getUserByEmail`.
    const users = await storage.getAllUsers();
    const existingUser = users.find(u => u.email?.toLowerCase() === email.toLowerCase());
    
    if (existingUser) {
      console.warn(`Signup failure: Email already exists: ${email}`); // Warn log
      return res.status(409).json({ success: false, error: 'User with this email already exists' });
    }
    
    // --- Password Hashing Placeholder --- //
    // TODO: Hash the password before storing it (e.g., using bcrypt)
    // Example: const hashedPassword = await bcrypt.hash(password, 10);
    const hashedPassword = password; // Placeholder
    // --- End Placeholder --- //

    // Prepare user data using Zod schema for validation
    const userData = insertUserSchema.parse({
      username: username || email.split('@')[0], // Use provided username or generate from email
      email,
      password: hashedPassword, // Store the (hashed) password
      fullName: fullName || null, // Optional fields
      profilePicture: profilePicture || null, // Optional fields
    });

    console.log(`Creating new user with username: ${userData.username}`); // Info log
    const newUser = await storage.createUser(userData);
    
    // Exclude password from the returned user object
    const { password: _, ...userWithoutPassword } = newUser;
    console.log(`Signup successful for new user ID: ${newUser.id}`); // Info log

    res.status(201).json({ success: true, user: userWithoutPassword });

  } catch (error) {
    console.error('Signup error:', error); // Error log
    if (error instanceof ZodError) {
        res.status(400).json({ success: false, error: 'Invalid signup data provided.', details: error.errors });
    } else {
        res.status(500).json({ 
          success: false,
          error: 'An error occurred during signup',
          details: error instanceof Error ? error.message : 'Unknown error' 
        });
    }
  }
});

export default router; 