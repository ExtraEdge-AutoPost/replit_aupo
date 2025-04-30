/**
 * Account-specific prompt routes
 * These routes handle fetching and updating the prompt text for a specific Instagram account
 */

import express, { Request, Response } from 'express';
import { storage } from '../storage';

const router = express.Router();

/**
 * GET /api/account-prompt/:accountId
 * Returns the prompt for a specific Instagram account
 */
router.get('/account-prompt/:accountId', async (req: Request, res: Response) => {
  try {
    const accountId = parseInt(req.params.accountId);
    if (isNaN(accountId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid account ID',
      });
    }
    
    const account = await storage.getInstagramAccount(accountId);
    if (!account) {
      return res.status(404).json({
        success: false,
        error: 'Instagram account not found',
      });
    }
    
    return res.json({
      success: true,
      prompt: account.promptText || '',
    });
  } catch (error) {
    console.error('Error fetching account prompt:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch account prompt',
    });
  }
});

/**
 * POST /api/account-prompt/:accountId
 * Updates the prompt for a specific Instagram account
 */
router.post('/account-prompt/:accountId', async (req: Request, res: Response) => {
  try {
    const accountId = parseInt(req.params.accountId);
    if (isNaN(accountId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid account ID',
      });
    }
    
    const { promptText } = req.body;
    if (typeof promptText !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Prompt text is required',
      });
    }
    
    const account = await storage.getInstagramAccount(accountId);
    if (!account) {
      return res.status(404).json({
        success: false,
        error: 'Instagram account not found',
      });
    }
    
    // Update the account prompt text
    await storage.updateInstagramAccount(accountId, {
      promptText,
    });
    
    return res.json({
      success: true,
      message: 'Account prompt updated successfully',
    });
  } catch (error) {
    console.error('Error updating account prompt:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to update account prompt',
    });
  }
});

export default router;