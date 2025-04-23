import express, { Request, Response } from 'express';
import { 
  generateSocialMediaCaption, 
  generateTrendingHashtags, 
  generateContentIdeas,
  analyzeImageContent,
  generateTextContent
} from '../utils/gemini-ai';
import { storage } from "../storage";
import { log } from "../vite";

const router = express.Router();

/**
 * POST /api/ai/generate-caption
 * Generates a social media caption using Gemini AI
 */
router.post('/generate-caption', async (req: Request, res: Response) => {
  try {
    const { 
      imageContext, 
      toneStyle = 'casual', 
      targetPlatform = 'Instagram', 
      additionalContext = '' 
    } = req.body;

    if (!imageContext) {
      return res.status(400).json({ error: 'Image context is required' });
    }

    const caption = await generateSocialMediaCaption(
      imageContext,
      toneStyle,
      targetPlatform,
      additionalContext
    );

    res.json({ caption });
  } catch (error) {
    console.error('Error generating caption:', error);
    res.status(500).json({ 
      error: 'Failed to generate caption', 
      details: (error as Error).message 
    });
  }
});

/**
 * POST /api/ai/generate-hashtags
 * Generates trending hashtags for a given topic
 */
router.post('/generate-hashtags', async (req: Request, res: Response) => {
  try {
    const { topic, count = 10 } = req.body;

    if (!topic) {
      return res.status(400).json({ error: 'Topic is required' });
    }

    const hashtags = await generateTrendingHashtags(topic, count);
    res.json({ hashtags });
  } catch (error) {
    console.error('Error generating hashtags:', error);
    res.status(500).json({ 
      error: 'Failed to generate hashtags', 
      details: (error as Error).message 
    });
  }
});

/**
 * POST /api/ai/generate-content-ideas
 * Generates content post ideas for a given niche
 */
router.post('/generate-content-ideas', async (req: Request, res: Response) => {
  try {
    const { niche, count = 5 } = req.body;

    if (!niche) {
      return res.status(400).json({ error: 'Niche is required' });
    }

    const ideas = await generateContentIdeas(niche, count);
    res.json({ ideas });
  } catch (error) {
    console.error('Error generating content ideas:', error);
    res.status(500).json({ 
      error: 'Failed to generate content ideas', 
      details: (error as Error).message 
    });
  }
});

/**
 * POST /api/ai/analyze-image
 * Analyzes image content and provides enhancement suggestions
 */
router.post('/analyze-image', async (req: Request, res: Response) => {
  try {
    const { imageDescription } = req.body;

    if (!imageDescription) {
      return res.status(400).json({ error: 'Image description is required' });
    }

    const analysis = await analyzeImageContent(imageDescription);
    res.json({ analysis });
  } catch (error) {
    console.error('Error analyzing image content:', error);
    res.status(500).json({ 
      error: 'Failed to analyze image content', 
      details: (error as Error).message 
    });
  }
});

// NEW Route: Generate caption for post preview using shared prompt
router.post('/generate-preview-caption', async (req: Request, res: Response) => {
  log('<<<<< HIT /api/ai/generate-preview-caption >>>>>'); // Log entry
  const { imageContext } = req.body; // Expecting some context, e.g., account bio/name

  if (!imageContext) {
    log('[/api/ai/generate-preview-caption] Error: Missing imageContext', 'error');
    return res.status(400).json({ success: false, error: 'Image context is required.' });
  }

  try {
    log('[/api/ai/generate-preview-caption] Fetching shared prompt...');
    const sharedPromptData = await storage.getSharedPrompt();

    if (!sharedPromptData || !sharedPromptData.promptText) {
      log('[/api/ai/generate-preview-caption] Error: Shared prompt not found or empty', 'error');
      return res.status(404).json({ success: false, error: 'Shared prompt not found or is empty.' });
    }
    
    const sharedPromptText = sharedPromptData.promptText;
    log(`[/api/ai/generate-preview-caption] Using shared prompt (ID: ${sharedPromptData.id})`);

    // Construct the final prompt for Gemini
    // Example: Combine shared prompt structure with specific image context
    // Assuming shared prompt might be like: "Create an Instagram caption about ${topic}. Tone: ${tone}"
    // We need a way to inject the context. Let's keep it simple for now:
    const combinedPrompt = `
      Generate an engaging Instagram caption based on the following:
      
      Context/Topic: ${imageContext} 
      
      Guidance from shared prompt: ${sharedPromptText}
      
      Please provide only the caption text, without any extra formatting or labels.
    `;

    log('[/api/ai/generate-preview-caption] Calling Gemini API...');
    const generatedCaption = await generateTextContent(combinedPrompt);
    log('[/api/ai/generate-preview-caption] Caption generated successfully.');

    log('[/api/ai/generate-preview-caption] Sending success JSON response...'); // Log before success response
    res.json({ success: true, caption: generatedCaption.trim() });

  } catch (error) {
    log('<<<<< ERROR in /api/ai/generate-preview-caption >>>>>', 'error'); // Log error entry
    console.error("Detailed error generating preview caption:", error); // Log full error
    const errorMessage = error instanceof Error ? error.message : String(error);
    log(`[/api/ai/generate-preview-caption] Sending error JSON response: ${errorMessage}`, 'error'); // Log before error response
    res.status(500).json({ success: false, error: 'Failed to generate caption', details: errorMessage });
  }
});

export default router;