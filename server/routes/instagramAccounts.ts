import { Router, Request, Response } from "express";
import { storage } from "../storage";
import { insertInstagramAccountSchema } from "../../shared/schema";
import { ZodError } from "zod";

const router = Router();

// POST request a Instagram token using code
router.post("/instagram-token", async (req: Request, res: Response) => {
  const { code } = req.body;
  const params = new URLSearchParams();
  params.append("client_id", process.env.VITE_INSTAGRAM_CLIENT_ID!);
  params.append("client_secret", process.env.VITE_INSTAGRAM_CLIENT_SECRET!);
  params.append("grant_type", "authorization_code");
  params.append("redirect_uri", process.env.VITE_INSTAGRAM_REDIRECT_URI!);
  params.append("code", code);
  try {
    const response = await fetch(
      "https://api.instagram.com/oauth/access_token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params,
      },
    );
    const data = await response.json();
    res.json(data);
  } catch(error) {
    res.status(500).json({ error: `Failed to fetch Instagram token : ${error}` });
  }
});

// Helper function to parse ID from request params
const parseIdParam = (param: string): number => {
  const id = parseInt(param, 10);
  if (isNaN(id)) {
    throw new Error("Invalid ID parameter");
  }
  return id;
};

// GET Instagram accounts by user ID
router.get(
  "/instagram-accounts/:userId",
  async (req: Request, res: Response) => {
    const { userId: userIdParam } = req.params;
    try {
      const userId = parseIdParam(userIdParam);
      console.log(`Getting Instagram accounts for user ID: ${userId}`); // Info log

      // Check if the user exists first
      const user = await storage.getUser(userId);
      if (!user) {
        console.warn(
          `Get IG accounts warning: User not found for ID: ${userId}`,
        ); // Warn log
        return res
          .status(404)
          .json({ success: false, error: "User not found" });
      }

      const accounts = await storage.getInstagramAccountsByUserId(userId);
      console.log(
        `Found ${accounts.length} Instagram accounts for user ID: ${userId}`,
      ); // Info log

      res.status(200).json({ success: true, accounts });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      console.error(
        `Error getting Instagram accounts for param "${userIdParam}":`,
        error,
      ); // Error log
      if (message === "Invalid ID parameter") {
        res
          .status(400)
          .json({ success: false, error: "Invalid user ID format." });
      } else {
        res
          .status(500)
          .json({
            success: false,
            error: "Failed to get Instagram accounts",
            details: message,
          });
      }
    }
  },
);

// POST create a new Instagram account
router.post("/instagram-accounts", async (req: Request, res: Response) => {
  try {
    const { userId, accountName, accountType, accessToken, bio, businessName } =
      req.body;

    // Validate required fields
    if (!userId || !accountName) {
      console.error("Create IG account error: Missing userId or accountName."); // Error log
      return res
        .status(400)
        .json({
          success: false,
          error: "User ID and account name are required",
        });
    }

    const parsedUserId = parseIdParam(String(userId)); // Validate user ID early
    console.log(
      `Attempting to create Instagram account for user ID: ${parsedUserId}, name: ${accountName}`,
    ); // Info log

    // Check if the user exists
    const user = await storage.getUser(parsedUserId);
    if (!user) {
      console.error(
        `Create IG account error: User not found for ID: ${parsedUserId}`,
      ); // Error log
      return res.status(404).json({ success: false, error: "User not found" });
    }

    // Validate with zod schema
    const accountData = insertInstagramAccountSchema.parse({
      userId: parsedUserId,
      accountName,
      bio: bio || "Business information", // Default if not provided
      businessName: businessName || "Business name", // Default if not provided
      accountType: accountType || "business", // Default to business
      accessToken: accessToken || null, // Optional
    });

    const account = await storage.createInstagramAccount(accountData);
    console.log(
      `Successfully created Instagram account ID: ${account.id} for user ID: ${parsedUserId}`,
    ); // Info log

    res.status(201).json({ success: true, account });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error creating Instagram account:", error); // Error log
    if (message === "Invalid ID parameter") {
      res
        .status(400)
        .json({ success: false, error: "Invalid user ID format." });
    } else if (error instanceof ZodError) {
      res
        .status(400)
        .json({
          success: false,
          error: "Invalid account data provided.",
          details: error.errors,
        });
    } else {
      res
        .status(500)
        .json({
          success: false,
          error: "Failed to create Instagram account",
          details: message,
        });
    }
  }
});

// PUT update an Instagram account by account ID
router.put(
  "/instagram-accounts/:accountId",
  async (req: Request, res: Response) => {
    const { accountId: accountIdParam } = req.params;
    try {
      const accountId = parseIdParam(accountIdParam);
      const { accountName, accessToken, accountType, bio, businessName } =
        req.body;

      console.log(`Attempting to update Instagram account ID: ${accountId}`); // Info log

      // Check if any updateable fields were provided
      if (
        accountName === undefined &&
        accessToken === undefined &&
        accountType === undefined &&
        bio === undefined &&
        businessName === undefined
      ) {
        console.warn(
          `Update IG account info: No fields provided for update for ID: ${accountId}`,
        ); // Warn log
        return res
          .status(400)
          .json({
            success: false,
            error: "No valid fields provided to update",
          });
      }

      // Check if the account exists
      const account = await storage.getInstagramAccount(accountId);
      if (!account) {
        console.error(
          `Update IG account error: Account not found for ID: ${accountId}`,
        ); // Error log
        return res
          .status(404)
          .json({ success: false, error: "Instagram account not found" });
      }

      // Prepare update data - only include fields explicitly passed
      // Use Partial<InsertInstagramAccount> for better type safety
      const updateData: Partial<typeof account> = {};
      if (accountName !== undefined) updateData.accountName = accountName;
      if (accessToken !== undefined) updateData.accessToken = accessToken;
      if (accountType !== undefined) updateData.accountType = accountType;
      if (bio !== undefined) updateData.bio = bio;
      if (businessName !== undefined) updateData.businessName = businessName;

      // Prevent sending empty update
      if (Object.keys(updateData).length === 0) {
        console.log(
          `Update IG account info: No schema fields to update for ID: ${accountId}`,
        ); // Info log
        return res
          .status(200)
          .json({
            success: true,
            account: account,
            message: "No updatable fields provided",
          });
      }

      console.log(
        `Updating IG account ID: ${accountId} with data:`,
        updateData,
      ); // Info log
      const updatedAccount = await storage.updateInstagramAccount(
        accountId,
        updateData,
      );
      console.log(`Successfully updated IG account ID: ${accountId}`); // Info log

      res.status(200).json({ success: true, account: updatedAccount });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      console.error(
        `Error updating Instagram account for param "${accountIdParam}":`,
        error,
      ); // Error log
      if (message === "Invalid ID parameter") {
        res
          .status(400)
          .json({ success: false, error: "Invalid account ID format." });
      } else {
        res
          .status(500)
          .json({
            success: false,
            error: "Failed to update Instagram account",
            details: message,
          });
      }
    }
  },
);

// Note: DELETE /instagram-accounts/:accountId is missing in the original code.
// If needed, it should be added here, ensuring it checks existence and handles errors.

export default router;
