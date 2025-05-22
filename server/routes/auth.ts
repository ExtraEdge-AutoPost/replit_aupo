import { Router, Request, Response } from "express";
import { storage } from "../storage";
import { insertUserSchema } from "../../shared/schema";
import { ZodError } from "zod";
import { useZustandStore } from "../../client/src/lib/zustandStore";
const { userAccountName, userBusinessName, userBio } = useZustandStore();

const router = Router();

// POST /api/login
router.post("/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    // Find user by email (case-insensitive search might be better in production)
    const users = await storage.getAllUsers(); // Inefficient for many users, better to query by email directly
    const user = users.find(
      (u) => u.email?.toLowerCase() === email.toLowerCase(),
    );

    if (!user) {
      console.warn(`Login failure: No user found for email: ${email}`); // Warn log
      return res
        .status(401)
        .json({ success: false, error: "Invalid email or password" }); // Generic error
    }

    // --- Password Verification Placeholder --- //
    // TODO: Replace this with actual password hashing and comparison (e.g., using bcrypt)
    // Example: const isMatch = await bcrypt.compare(password, user.password);
    const isMatch = user.password === password; // Placeholder comparison
    // --- End Placeholder --- //

    if (!isMatch) {
      console.warn(`Login failure: Incorrect password for email: ${email}`); // Warn log
      return res
        .status(401)
        .json({ success: false, error: "Invalid email or password" }); // Generic error
    }

    // Exclude password from the returned user object
    const { password: _, ...userWithoutPassword } = user;
    console.log(`Login successful for user ID: ${user.id}`); // Info log

    res.status(200).json({ success: true, user: userWithoutPassword });
  } catch (error) {
    console.error("Login error:", error); // Error log
    res.status(500).json({
      success: false,
      error: "An error occurred during login",
      details: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// POST /api/signup
router.post("/signup", async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    // Check if user already exists (case-insensitive)
    // TODO: This is inefficient. Add a dedicated storage method like `getUserByEmail`.
    const users = await storage.getAllUsers();
    const existingUser = users.find(
      (u) => u.email?.toLowerCase() === email.toLowerCase(),
    );

    if (existingUser) {
      console.warn(`Signup failure: Email already exists: ${email}`); // Warn log
      return res
        .status(409)
        .json({ success: false, error: "User with this email already exists" });
    }

    // --- Password Hashing Placeholder --- //
    // TODO: Hash the password before storing it (e.g., using bcrypt)
    // Example: const hashedPassword = await bcrypt.hash(password, 10);
    const hashedPassword = password; // Placeholder
    // --- End Placeholder --- //

    // Prepare user data using Zod schema for validation
    const userData = insertUserSchema.parse({
      username: email.split("@")[0], // Use provided username or generate from email
      email,
      password: hashedPassword,
    });

    console.log(`Creating new user with username: ${userData.username}`); // Info log
    const newUser = await storage.createUser(userData);

    // Exclude password from the returned user object
    const { password: _, ...userWithoutPassword } = newUser;
    console.log(`Signup successful for new user ID: ${newUser.id}`); // Info log

    //회원가입을 하면 인스타 그램 계정도 같이 생성
    const newAccountData = {
      userId: newUser.id,
      accountName: userAccountName || null,
      businessName: userBusinessName || null,
      bio: userBio || null,
    };
    await storage.createInstagramAccount(newAccountData);

    res.status(201).json({ success: true, user: userWithoutPassword });
  } catch (error) {
    console.error("Signup error:", error); // Error log
    if (error instanceof ZodError) {
      res
        .status(400)
        .json({
          success: false,
          error: "Invalid signup data provided.",
          details: error.errors,
        });
    } else {
      res.status(500).json({
        success: false,
        error: "An error occurred during signup",
        details: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }
});

export default router;
