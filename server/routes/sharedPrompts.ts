import { Router, Request, Response } from "express";
import { storage } from "../storage";
import { insertSharedPromptSchema } from "@shared/schema";
import { z } from "zod";

const router = Router();

/**
 * GET /api/shared-prompt
 * Returns the current shared prompt
 */
router.get('/shared-prompt', async (_req: Request, res: Response) => {
  try {
    const prompt = await storage.getSharedPrompt();
    
    res.json({
      success: true,
      prompt: prompt || null
    });
  } catch (error) {
    console.error('Error fetching shared prompt:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch shared prompt'
    });
  }
});

/**
 * POST /api/shared-prompt
 * Creates or updates the shared prompt
 */
router.post('/shared-prompt', async (req: Request, res: Response) => {
  try {
    const schema = insertSharedPromptSchema.safeParse(req.body);
    
    if (!schema.success) {
      return res.status(400).json({
        success: false,
        error: schema.error.format()
      });
    }
    
    const prompt = await storage.createOrUpdateSharedPrompt(schema.data);
    
    res.json({
      success: true,
      prompt
    });
  } catch (error) {
    console.error('Error updating shared prompt:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update shared prompt'
    });
  }
});

export default router;