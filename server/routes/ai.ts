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

// Helper function to replace variables in the prompt
function fillPromptVariables(promptTemplate: string, variables: Record<string, string>): string {
  let filledPrompt = promptTemplate;
  // Regex to find {{VariableName}}
  const variableRegex = /\{\{([^}]+)\}\}/g; 
  
  let match;
  while ((match = variableRegex.exec(promptTemplate)) !== null) {
    const variableName = match[1].trim(); // Get the name inside brackets
    const replacementValue = variables[variableName] || ''; // Get value from variables object, default to empty string
    
    // Replace all occurrences of this specific variable placeholder
    // Need another regex for replacement to handle global flag correctly
    const placeholderRegex = new RegExp(`\\{\\{\\s*${variableName}\\s*\\}\\}`, 'g');
    filledPrompt = filledPrompt.replace(placeholderRegex, replacementValue);
  }
  
  return filledPrompt;
}

// NEW Route: Generate caption for post preview using shared prompt
router.post('/generate-preview-caption', async (req: Request, res: Response) => {
  log('<<<<< HIT /api/ai/generate-preview-caption (Variables) >>>>>');
  // Expect 'variables' object instead of 'imageContext'
  const { variables } = req.body as { variables: Record<string, string> }; 

  if (!variables || typeof variables !== 'object') {
    log('[/api/ai/generate-preview-caption] Error: Missing or invalid variables object', 'error');
    return res.status(400).json({ success: false, error: 'Variables object is required.' });
  }
  log('[/api/ai/generate-preview-caption] Received variables:', JSON.stringify(variables));


  try {
    log('[/api/ai/generate-preview-caption] Fetching shared prompt...');
    const sharedPromptData = await storage.getSharedPrompt();

    if (!sharedPromptData || !sharedPromptData.promptText) {
      log('[/api/ai/generate-preview-caption] Error: Shared prompt not found or empty', 'error');
      return res.status(404).json({ success: false, error: 'Shared prompt not found or is empty.' });
    }

    const sharedPromptTemplate = sharedPromptData.promptText;
    log(`[/api/ai/generate-preview-caption] Using shared prompt template (ID: ${sharedPromptData.id})`);

    // --- Fill variables in the prompt template ---
    const finalPrompt = fillPromptVariables(sharedPromptTemplate, variables);
    log(`[/api/ai/generate-preview-caption] Final prompt after variable replacement:\n${finalPrompt}`);
    // --- Variable replacement done ---

    log('[/api/ai/generate-preview-caption] Calling Gemini API with final prompt...');
    // Use the finalPrompt with replaced variables
    const generatedCaption = await generateTextContent(finalPrompt); 
    log('[/api/ai/generate-preview-caption] Caption generated successfully.');

    log('[/api/ai/generate-preview-caption] Sending success JSON response...');
    res.json({ success: true, caption: generatedCaption.trim() });

  } catch (error) {
     log('<<<<< ERROR in /api/ai/generate-preview-caption (Variables) >>>>>', 'error'); 
     console.error("Detailed error generating preview caption:", error); 
     const errorMessage = error instanceof Error ? error.message : String(error);
     log(`[/api/ai/generate-preview-caption] Sending error JSON response: ${errorMessage}`, 'error'); 
     res.status(500).json({ success: false, error: 'Failed to generate caption', details: errorMessage });
  }
});

export default router;