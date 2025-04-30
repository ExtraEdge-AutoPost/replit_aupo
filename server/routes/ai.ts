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
      return res.status(400).json({ 
        success: false, 
        error: 'Image context is required' 
      });
    }

    // Validate the API key is available
    if (!process.env.GOOGLE_GEMINI_API_KEY) {
      console.error('Missing Gemini API key in environment variables');
      return res.status(500).json({
        success: false,
        error: 'Missing API credentials',
        details: 'The Gemini API key is missing. Please provide a valid API key.'
      });
    }

    console.log(`Generating caption for: ${imageContext.substring(0, 50)}... (${toneStyle}, ${targetPlatform})`);
    
    // Log if there's an additionalContext parameter with account details
    if (additionalContext) {
      console.log('--- Generating Caption with Direct API Call ---');
      console.log('Additional Context:', additionalContext);
    }
    
    // Extract possible account info from the additionalContext
    let accountName = '';
    let accountBio = '';
    let businessName = '';
    
    try {
      if (additionalContext && typeof additionalContext === 'string') {
        // Try to extract account info if it exists in additionalContext
        // Looking for patterns like "Account Name: X, Business Name: Y, Bio: Z"
        const nameMatch = additionalContext.match(/Account Name:?\s*([^,]+)/i);
        const bioMatch = additionalContext.match(/Bio:?\s*([^,]+)/i);
        const businessMatch = additionalContext.match(/Business Name:?\s*([^,]+)/i);
        
        accountName = nameMatch ? nameMatch[1].trim() : '';
        accountBio = bioMatch ? bioMatch[1].trim() : '';
        businessName = businessMatch ? businessMatch[1].trim() : '';
        
        console.log('--- Extracted Account Information ---');
        console.log('Account Name:', accountName || '(not found)');
        console.log('Business Name:', businessName || '(not found)');
        console.log('Account Bio:', accountBio || '(not found)');
      }
    } catch (e) {
      console.error('Error parsing additionalContext:', e);
    }
    
    const caption = await generateSocialMediaCaption(
      imageContext,
      toneStyle,
      targetPlatform,
      additionalContext
    );

    console.log(`Caption generated successfully (${caption.length} chars)`);
    res.json({ success: true, caption });
  } catch (error) {
    console.error('Error generating caption:', error);
    
    // Send more helpful error message to client
    let errorMessage = 'Failed to generate caption';
    let details = (error instanceof Error) ? error.message : 'Unknown error';
    
    // Customize error message based on error type
    if (error instanceof Error) {
      if (error.message.includes('API key')) {
        errorMessage = 'API authentication error';
      } else if (error.message.includes('rate limit')) {
        errorMessage = 'API rate limit exceeded';
      } else if (error.message.includes('invalid request')) {
        errorMessage = 'Invalid request to AI service';
      }
    }
    
    res.status(500).json({ 
      success: false,
      error: errorMessage, 
      details: details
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
  
  // --- Define Mappings ---
  const variableMap: Record<string, string> = {
    '%business%': variables.businessName || '',
    '%summary%': variables.accountBio || '',
    '%subject%': variables.accountName || '',
    // Add direct {{}} mappings if needed as fallback/alternative
    '{{businessName}}': variables.businessName || '',
    '{{accountBio}}': variables.accountBio || '',
    '{{accountName}}': variables.accountName || '',
    '{{imageDescription}}': variables.imageDescription || '',
    '{{selectedKeywords}}': variables.selectedKeywords || '',
    '{{imageTitle}}': variables.imageTitle || '',
  };

  // --- Replace Known Variables ---
  for (const placeholder in variableMap) {
    // Escape special characters in the placeholder for regex creation
    const escapedPlaceholder = placeholder.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    const placeholderRegex = new RegExp(escapedPlaceholder, 'g');
    filledPrompt = filledPrompt.replace(placeholderRegex, variableMap[placeholder]);
  }

  // --- Optional: Replace any remaining {{Var}} if not covered above ---
  const fallbackRegex = /\{\{([^}]+)\}\}/g;
  filledPrompt = filledPrompt.replace(fallbackRegex, (match, variableName) => {
      const trimmedName = variableName.trim();
      return variables[trimmedName] || ''; // Use value or empty string
  });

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

  // Validate the API key is available
  if (!process.env.GOOGLE_GEMINI_API_KEY) {
    const errorMsg = 'Missing Gemini API key in environment variables';
    log(`[/api/ai/generate-preview-caption] Error: ${errorMsg}`, 'error');
    return res.status(500).json({
      success: false,
      error: 'Missing API credentials',
      details: 'The Gemini API key is missing. Please provide a valid API key.'
    });
  }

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
    
    try {
      // Use the finalPrompt with replaced variables
      const generatedCaption = await generateTextContent(finalPrompt); 
      log(`[/api/ai/generate-preview-caption] Caption generated successfully (${generatedCaption.length} chars).`);

      log('[/api/ai/generate-preview-caption] Sending success JSON response...');
      return res.json({ success: true, caption: generatedCaption.trim() });
    } catch (aiError) {
      // Handle specific AI-related errors separately for better error messages
      log(`[/api/ai/generate-preview-caption] AI generation error: ${aiError}`, 'error');
      
      // Customize error message based on error type
      let errorMessage = 'Failed to generate caption';
      let details = (aiError instanceof Error) ? aiError.message : 'Unknown error';
      
      if (aiError instanceof Error) {
        if (aiError.message.includes('API key')) {
          errorMessage = 'API authentication error';
        } else if (aiError.message.includes('rate limit')) {
          errorMessage = 'API rate limit exceeded';
        } else if (aiError.message.includes('invalid request')) {
          errorMessage = 'Invalid request to AI service';
        }
      }
      
      return res.status(500).json({ 
        success: false, 
        error: errorMessage, 
        details: details
      });
    }
  } catch (error) {
     log('<<<<< ERROR in /api/ai/generate-preview-caption (Variables) >>>>>', 'error'); 
     console.error("Detailed error generating preview caption:", error); 
     const errorMessage = error instanceof Error ? error.message : String(error);
     log(`[/api/ai/generate-preview-caption] Sending error JSON response: ${errorMessage}`, 'error'); 
     res.status(500).json({ success: false, error: 'Failed to process request', details: errorMessage });
  }
});

/**
 * POST /api/ai/generate-account-caption
 * Generates captions using account-specific prompt
 */
router.post('/generate-account-caption', async (req: Request, res: Response) => {
  log('<<<<< HIT /api/ai/generate-account-caption (Variables) >>>>>');
  // Expect variables object and accountId
  const { variables, accountId } = req.body as { 
    variables: Record<string, string>,
    accountId: number 
  }; 

  if (!variables || typeof variables !== 'object') {
    log('[/api/ai/generate-account-caption] Error: Missing or invalid variables object', 'error');
    return res.status(400).json({ success: false, error: 'Variables object is required.' });
  }

  if (!accountId || isNaN(accountId)) {
    log('[/api/ai/generate-account-caption] Error: Missing or invalid accountId', 'error');
    return res.status(400).json({ success: false, error: 'Valid account ID is required.' });
  }

  log('[/api/ai/generate-account-caption] Received variables:', JSON.stringify(variables));
  log(`[/api/ai/generate-account-caption] Account ID: ${accountId}`);

  // Validate the API key is available
  if (!process.env.GOOGLE_GEMINI_API_KEY) {
    const errorMsg = 'Missing Gemini API key in environment variables';
    log(`[/api/ai/generate-account-caption] Error: ${errorMsg}`, 'error');
    return res.status(500).json({
      success: false,
      error: 'Missing API credentials',
      details: 'The Gemini API key is missing. Please provide a valid API key.'
    });
  }

  try {
    log('[/api/ai/generate-account-caption] Fetching account prompt...');
    const account = await storage.getInstagramAccount(accountId);

    if (!account) {
      log('[/api/ai/generate-account-caption] Error: Instagram account not found', 'error');
      return res.status(404).json({ success: false, error: 'Instagram account not found.' });
    }

    if (!account.promptText) {
      log('[/api/ai/generate-account-caption] Error: Account has no prompt set', 'error');
      return res.status(404).json({ 
        success: false, 
        error: 'Account prompt not found or is empty.',
        message: 'This account does not have a prompt set. Please create an account-specific prompt first.' 
      });
    }

    const accountPromptTemplate = account.promptText;
    log(`[/api/ai/generate-account-caption] Using account prompt template for account ID: ${accountId}`);

    // --- Fill variables in the prompt template ---
    const finalPrompt = fillPromptVariables(accountPromptTemplate, variables);
    log(`[/api/ai/generate-account-caption] Final prompt after variable replacement:\n${finalPrompt}`);
    // --- Variable replacement done ---

    log('[/api/ai/generate-account-caption] Calling Gemini API with final prompt...');
    
    try {
      // Use the finalPrompt with replaced variables
      const generatedCaption = await generateTextContent(finalPrompt); 
      log(`[/api/ai/generate-account-caption] Caption generated successfully (${generatedCaption.length} chars).`);

      log('[/api/ai/generate-account-caption] Sending success JSON response...');
      return res.json({ success: true, caption: generatedCaption.trim() });
    } catch (aiError) {
      // Handle specific AI-related errors separately for better error messages
      log(`[/api/ai/generate-account-caption] AI generation error: ${aiError}`, 'error');
      
      // Customize error message based on error type
      let errorMessage = 'Failed to generate caption';
      let details = (aiError instanceof Error) ? aiError.message : 'Unknown error';
      
      if (aiError instanceof Error) {
        if (aiError.message.includes('API key')) {
          errorMessage = 'API authentication error';
        } else if (aiError.message.includes('rate limit')) {
          errorMessage = 'API rate limit exceeded';
        } else if (aiError.message.includes('invalid request')) {
          errorMessage = 'Invalid request to AI service';
        }
      }
      
      return res.status(500).json({ 
        success: false, 
        error: errorMessage,
        details: details
      });
    }
  } catch (error) {
    log(`[/api/ai/generate-account-caption] Server error: ${error}`, 'error');
    return res.status(500).json({ 
      success: false, 
      error: 'Server error while generating caption' 
    });
  }
});

export default router;