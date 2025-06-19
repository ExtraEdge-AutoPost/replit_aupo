import { Router, Request, Response } from "express";
import { storage } from "../storage";
import { insertInstagramAccountSchema } from "../../shared/schema";
import { ZodError } from "zod";

const router = Router();


async function attemptGetProfile(instaId:string, longToken:string):Promise<any> {
  const targetId:bigint = BigInt(instaId);
  const targetMax:bigint = targetId + BigInt('5');
  const targetMin:bigint = targetId - BigInt('5');
  let attempt = 1;
  for(let i=targetId; i <= targetMax; i++) {
    const req_profile_Uri = `https://graph.instagram.com/${process.env.VITE_INSTAGRAM_API_VERSION}/${i}
    ?fields=username,name,biography,profile_picture_url
    &access_token=${longToken}
    `;
    const response = await fetch(req_profile_Uri.replaceAll(" ", ""));
    const result = await response.json();
    console.log(`\n\n targetId: ${i}\nresult :\n ${JSON.stringify(result)}\n\n`);
    if(!result.error) {
      return {success: true, attempt:attempt, result: result};
    }
    attempt++;
  }
  for(let i=targetId; i >= targetMin; i--) {
    const req_profile_Uri = `https://graph.instagram.com/${process.env.VITE_INSTAGRAM_API_VERSION}/${i}
    ?fields=username,name,biography,profile_picture_url
    &access_token=${longToken}
    `;
    const response = await fetch(req_profile_Uri.replaceAll(" ", ""));
    const result = await response.json();
    console.log(`\n\n targetId: ${i}\nresult :\n ${JSON.stringify(result)}\n\n`);
    if(!result.error) {
      return {success: true, attempt:attempt, result: result};
    }
    attempt++;
  }
  return {success: false, error: 'attemptGetProfile response error'};
}

// GET request a Instagram token using code
router.get("/instagram-token", async (req: Request, res: Response) => {
  const { code, userId } = req.query;
  const parsedUserId = Number(userId);

  const params = new URLSearchParams();
  params.append("client_id", process.env.VITE_INSTAGRAM_CLIENT_ID!);
  params.append("client_secret", process.env.VITE_INSTAGRAM_CLIENT_SECRET!);
  params.append("grant_type", "authorization_code");
  params.append("redirect_uri", process.env.VITE_INSTAGRAM_REDIRECT_URI!);
  params.append("code", code!.toString());
  try {
    //단기토큰 과 인스타그램 사용자 id 받기
    const response = await fetch(process.env.VITE_INSTAGRAM_TOKEN_URL!, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params,
    });
    if (!response.ok) throw new Error(`res.status error: ${response.status}`);
    const result = await response.json();
    const { access_token, user_id:getId, permissions } = result;
    console.log(`\n getId: ${getId}\n access_token : ${access_token}\n`);

    //단기토큰을 장기토큰으로 교환하기
    const req_longToken_Uri = `${process.env.VITE_INSTAGRAM_LONG_TOKEN_URL}
    ?grant_type=ig_exchange_token
    &client_secret=${process.env.VITE_INSTAGRAM_CLIENT_SECRET}
    &access_token=${access_token}
    `;
    const responseLongToken = await fetch(
      req_longToken_Uri.replaceAll(" ", ""),
    );
    if (!responseLongToken.ok){
      console.log(`responseLongToken.status error: ${responseLongToken.status}`);
      throw new Error(
        `responseLongToken.status error: ${responseLongToken.status}`,
      );
    }
    const resultLongToken = await responseLongToken.json();
    const longToken = resultLongToken.access_token;

    //인스타그램에서 프로필 정보 받아오기
    let attemptCount = 0;
    const resultProfile = await attemptGetProfile(getId.toString(), longToken);
    if(!resultProfile.success) throw new Error(resultProfile.error);
    attemptCount = resultProfile.attempt;
          
    const {
      username: accountName,
      name: businessName,
      biography: bio,
      profile_picture_url: profilePicture,
      id:originId
    } = resultProfile.result;

    //인스타그램 정보 업데이트 하기
    const instagramAccounts =
      await storage.getInstagramAccountsByUserId(parsedUserId);
    if (instagramAccounts.length > 0) {
      const instagramAccount = instagramAccounts[0].id;
      const updateData = {
        accountName,
        businessName,
        businessId: originId.toString(),
        bio,
        profilePicture,
        accessToken: longToken,
        tokenRefresh: new Date(),
      };
      const accountResult = await storage.updateInstagramAccount(
        instagramAccount,
        updateData,
      );
      const {
        id: instagram_account_id,
        userId: insta_user_id,
        businessId: business_id,
        accessToken: token,
        ...enhancedAccount
      } = accountResult;
      res.json({ success: true, accountData: enhancedAccount, attemptCount: attemptCount, getId: getId, originId: originId });
    } else {
      throw new Error(
        `instagramAccount length error: ${instagramAccounts.length}`,
      );
    }
  } catch (error) {
    console.error(`[Err instagram connect] ${error}`);
    res.json({ success: false, error: `[Err instagram connect] ${error}` });
  }
});

// GET request a Instagram token refresh using long lived token
router.get("/instagram-refresh-token", async (req: Request, res: Response) => {
  const { access_token } = req.query;
  const reqUri = `${process.env.VITE_INSTAGRAM_REFRESH_TOKEN_URL}
  ?grant_type=ig_refresh_token
  &access_token=${access_token}
  `;
  try {
    const response = await fetch(reqUri.replaceAll(" ", ""));
    if (!response.ok) throw new Error(`res.status error: ${response.status}`);
    const result = await response.json();
    res.json({ success: true, data: result });
  } catch (error) {
    res.json({
      success: false,
      error: `[Err instagram-refresh-token] ${error}`,
    });
  }
});

// GET request a Instagram user media
router.get("/instagram-media", async (req: Request, res: Response) => {
  const { access_token, user_id } = req.query;
  const reqUri = `https://graph.instagram.com/${process.env.VITE_INSTAGRAM_API_VERSION}/${user_id}/media
  ?fields=id,caption,media_type,media_url,permalink,timestamp,username
  &access_token=${access_token}
  `;
  try {
    const response = await fetch(reqUri.replaceAll(" ", ""));
    if (!response.ok) throw new Error(`res.status error: ${response.status}`);
    const result = await response.json();
    res.json({ success: true, data: result });
  } catch (error) {
    res.json({ success: false, error: `[Err instagram-media] ${error}` });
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

      const account = accounts.map((list) => ({
        instagramId: list.id,
        ...list,
      }));
      const [
        {
          id,
          userId: insta_user_id,
          businessId,
          accessToken,
          ...enhancedAccounts
        },
      ] = account;

      res.status(200).json({ success: true, accounts: [enhancedAccounts] });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      console.error(
        `Error getting Instagram accounts for param "${userIdParam}": ${error}`,
      ); // Error log
      if (message === "Invalid ID parameter") {
        res
          .status(400)
          .json({ success: false, error: "Invalid user ID format." });
      } else {
        res.status(500).json({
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
    const {
      userId,
      accountName,
      businessName,
      businessId,
      bio,
      profilePicture,
      accessToken,
      tokenRefresh,
    } = req.body;

    // Validate required fields
    if (!userId) {
      console.error("Create IG account error: Missing userId or accountName."); // Error log
      return res.status(400).json({
        success: false,
        error: "User ID and account name are required",
      });
    }

    const parsedUserId = parseIdParam(String(userId)); // Validate user ID early
    console.log(
      `Attempting to create Instagram account for user ID: ${parsedUserId}`,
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
      businessName,
      businessId: businessId || null,
      bio,
      profilePicture: profilePicture || null,
      accessToken: accessToken || null, // Optional
      tokenRefresh: tokenRefresh || null,
    });

    const account = await storage.createInstagramAccount(accountData);
    console.log(
      `Successfully created Instagram account ID: ${account.id} for user ID: ${parsedUserId}`,
    ); // Info log

    const {
      businessId: business_id,
      accessToken: token,
      ...enhancedAccount
    } = account;

    res.status(201).json({ success: true, account: [enhancedAccount] });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error creating Instagram account:", error); // Error log
    if (message === "Invalid ID parameter") {
      res
        .status(400)
        .json({ success: false, error: "Invalid user ID format." });
    } else if (error instanceof ZodError) {
      res.status(400).json({
        success: false,
        error: "Invalid account data provided.",
        details: error.errors,
      });
    } else {
      res.status(500).json({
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
      const {
        accountName,
        businessName,
        businessId,
        bio,
        profilePicture,
        accessToken,
        tokenRefresh,
        customPrompt,
        relationKeywords,
      } = req.body;

      console.log(
        `Attempting to update Instagram account ID: ${accountId}`,
        req.body,
      ); // Info log with request body

      // Check if any updateable fields were provided - also check for client-side field names
      if (
        accountName === undefined &&
        businessName === undefined &&
        businessId === undefined &&
        bio === undefined &&
        profilePicture === undefined &&
        accessToken === undefined &&
        tokenRefresh === undefined &&
        customPrompt === undefined &&
        relationKeywords === undefined
      ) {
        console.warn(
          `Update IG account info: No fields provided for update for ID: ${accountId}`,
        ); // Warn log
        return res.status(400).json({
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
      // Use a generic object for the update data to avoid TypeScript errors
      const updateData: Record<string, any> = {};

      // Handle server-side field names
      if (accountName !== undefined) updateData.account_name = accountName;
      if (businessName !== undefined) updateData.business_name = businessName;
      if (businessId !== undefined) updateData.business_id = businessId;
      if (bio !== undefined) updateData.bio = bio;
      if (profilePicture !== undefined)
        updateData.profile_picture = profilePicture;
      if (accessToken !== undefined) updateData.access_token = accessToken;
      if (tokenRefresh !== undefined) updateData.token_refresh = tokenRefresh;
      if (customPrompt !== undefined) updateData.custom_prompt = customPrompt;
      if (relationKeywords !== undefined)
        updateData.relation_keywords = relationKeywords;

      // Convert the generic update data to the proper format for the storage layer
      // by mapping the snake_case database field names to the camelCase properties
      const formattedUpdateData: Partial<typeof account> = {};

      if (updateData.account_name !== undefined)
        formattedUpdateData.accountName = updateData.account_name;
      if (updateData.business_name !== undefined)
        formattedUpdateData.businessName = updateData.business_name;
      if (updateData.business_id !== undefined)
        formattedUpdateData.businessId = updateData.business_id;
      if (updateData.bio !== undefined)
        formattedUpdateData.bio = updateData.bio;
      if (updateData.profile_picture !== undefined)
        formattedUpdateData.profilePicture = updateData.profile_picture;
      if (updateData.access_token !== undefined)
        formattedUpdateData.accessToken = updateData.access_token;
      if (updateData.token_refresh !== undefined)
        formattedUpdateData.tokenRefresh = updateData.token_refresh;
      if (updateData.custom_prompt !== undefined)
        formattedUpdateData.customPrompt = updateData.custom_prompt;
      if (updateData.relation_keywords !== undefined)
        formattedUpdateData.relationKeywords = updateData.relation_keywords;

      // Prevent sending empty update
      if (Object.keys(formattedUpdateData).length === 0) {
        console.log(
          `Update IG account info: No schema fields to update for ID: ${accountId}`,
        ); // Info log
        return res.status(200).json({
          success: true,
          account: account,
          message: "No updatable fields provided",
        });
      }

      console.log(
        `Updating IG account ID: ${accountId} with data:`,
        formattedUpdateData,
      ); // Info log
      const updatedAccount = await storage.updateInstagramAccount(
        accountId,
        formattedUpdateData,
      );
      console.log(`Successfully updated IG account ID: ${accountId}`); // Info log

      // Add businessName field to updated account for client compatibility
      const enhancedAccount = {
        ...updatedAccount,
        businessName: updatedAccount.businessName, // map instagramIdName to businessName for front-end
      };

      res.status(200).json({ success: true, account: enhancedAccount });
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
        res.status(500).json({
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
