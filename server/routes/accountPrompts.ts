import { Router, Request, Response } from 'express';
import { storage } from '../storage';
import { z } from 'zod';
import { log } from '../vite';

const router = Router();

/**
 * GET /api/account-prompt/:accountId
 * Returns the account-specific prompt for a given Instagram account
 */
router.get('/account-prompt/:accountId', async (req: Request, res: Response) => {
  try {
    const accountId = parseInt(req.params.accountId);
    
    if (isNaN(accountId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid account ID'
      });
    }
    
    log(`Fetching account prompt for account ID: ${accountId}`);
    
    const account = await storage.getInstagramAccount(accountId);
    
    if (!account) {
      return res.status(404).json({
        success: false,
        error: 'Instagram account not found'
      });
    }
    
    res.json({
      success: true,
      prompt: account.customPrompt || null
    });
  } catch (error) {
    console.error('Error fetching account prompt:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch account prompt'
    });
  }
});

/**
 * POST /api/account-prompt/:accountId
 * Updates the account-specific prompt for a given Instagram account
 */
router.post('/account-prompt/:accountId', async (req: Request, res: Response) => {
  try {
    const accountId = parseInt(req.params.accountId);
    
    if (isNaN(accountId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid account ID'
      });
    }
    
    // Validate request body
    const schema = z.object({
      customPrompt: z.string().min(1).max(2000)
    });
    
    const validationResult = schema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        error: 'Invalid request body',
        details: validationResult.error.format()
      });
    }
    
    const { customPrompt } = validationResult.data;
    
    // Check if account exists
    const account = await storage.getInstagramAccount(accountId);
    
    if (!account) {
      return res.status(404).json({
        success: false,
        error: 'Instagram account not found'
      });
    }
    
    log(`Updating account prompt for account ID: ${accountId}`);
    
    // Update account prompt
    const updatedAccount = await storage.updateInstagramAccount(accountId, {
      customPrompt
    });
    
    res.json({
      success: true,
      account: updatedAccount
    });
  } catch (error) {
    console.error('Error updating account prompt:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update account prompt'
    });
  }
});

export default router;