import { GoogleGenerativeAI, GenerativeModel, HarmBlockThreshold, HarmCategory } from '@google/generative-ai';

// Load API key from environment variables
const apiKey = process.env.GOOGLE_GEMINI_API_KEY;

if (!apiKey) {
  console.error('Missing Google Gemini API key. Set GOOGLE_GEMINI_API_KEY in your environment.');
}

// Initialize the Google Generative AI library
const genAI = new GoogleGenerativeAI(apiKey || '');

// Default safety settings - adjust as needed
const defaultSafetySettings = [
  {
    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
  {
    category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
  {
    category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
  {
    category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
];

// Default generation config
const defaultGenerationConfig = {
  temperature: 0.7,
  topK: 40,
  topP: 0.95,
  maxOutputTokens: 1024,
};

// Gemini model options
export const DEFAULT_MODEL = 'gemini-1.5-flash';
export const FALLBACK_MODEL = 'gemini-1.5-pro'; // Fallback model for rate limit issues

/**
 * Get a configured Gemini model instance
 * @param modelName The name of the model to use (defaults to 'gemini-1.5-flash')
 * @returns A configured GenerativeModel instance
 */
export function getGeminiModel(modelName = DEFAULT_MODEL): GenerativeModel {
  return genAI.getGenerativeModel({
    model: modelName,
    safetySettings: defaultSafetySettings,
    generationConfig: defaultGenerationConfig,
  });
}

/**
 * Generate text content using Gemini AI with fallback
 * @param prompt The text prompt to send to Gemini
 * @param modelName Optional model name override
 * @param useRetry Whether to use retry/fallback strategy (default true)
 * @returns Generated text response
 */
export async function generateTextContent(prompt: string, modelName?: string, useRetry: boolean = true): Promise<string> {
  if (!apiKey) {
    console.error('Missing Google Gemini API key. Set GOOGLE_GEMINI_API_KEY in your environment.');
    throw new Error('Missing Gemini API key');
  }

  // If no model specified, start with DEFAULT_MODEL
  const initialModel = modelName || DEFAULT_MODEL;
  
  try {
    // First attempt with the specified model
    console.log(`Attempting to generate content with model: ${initialModel}`);
    const model = getGeminiModel(initialModel);
    
    // Add extra logging for debugging
    console.log(`Sending prompt to Gemini API (length: ${prompt.length} chars)`);
    
    const result = await model.generateContent(prompt);
    
    if (!result || !result.response) {
      console.error('Gemini API returned empty response');
      throw new Error('Received empty response from Gemini API');
    }
    
    const text = result.response.text();
    console.log(`Received response from Gemini (length: ${text.length} chars)`);
    
    return text;
  } catch (error) {
    // Detailed error logging
    console.error('Error generating content with Gemini:', error);
    
    // Check for rate limit error and try fallback model
    if (useRetry && 
        (initialModel !== FALLBACK_MODEL) && 
        (error instanceof Error) && 
        (error.message.includes('429') || error.message.includes('rate limit'))) {
      
      console.log(`Hitting rate limit with ${initialModel}, trying fallback model ${FALLBACK_MODEL}...`);
      
      try {
        // Add a short delay before retrying
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Try with fallback model
        return await generateTextContent(prompt, FALLBACK_MODEL, false); // Prevent infinite recursion
      } catch (fallbackError) {
        console.error('Error with fallback model:', fallbackError);
        throw new Error('All AI models are rate limited. Please try again later.');
      }
    }
    
    // If not a rate limit error or fallback failed, handle other error types
    if (error instanceof Error) {
      if (error.message.includes('429') || error.message.includes('rate limit')) {
        throw new Error('Gemini API rate limit exceeded. Please try again later.');
      } else if (error.message.includes('401') || error.message.includes('auth')) {
        throw new Error('Invalid Gemini API key. Please check your API credentials.');
      } else if (error.message.includes('400') || error.message.includes('invalid request')) {
        throw new Error('Invalid request to Gemini API. The prompt may contain prohibited content.');
      }
    }
    
    throw new Error(`Failed to generate content: ${(error instanceof Error) ? error.message : 'Unknown error'}`);
  }
}

/**
 * Generate social media captions using Gemini AI
 * @param imageContext Description of the image or subject
 * @param toneStyle Desired tone (casual, professional, humorous, etc.)
 * @param targetPlatform Social media platform (Instagram, Twitter, etc.)
 * @param additionalContext Any other details to consider
 * @returns Generated caption suggestions
 */
export async function generateSocialMediaCaption(
  imageContext: string, 
  toneStyle: string = 'casual', 
  targetPlatform: string = 'Instagram',
  additionalContext: string = ''
): Promise<string> {
  // Extract account information from additionalContext if available
  let accountInfo = '';
  if (additionalContext) {
    console.log('--- Generating Caption with Server-side Function ---');
    console.log('Additional Context provided:', additionalContext);
    
    // Look for account information patterns
    const businessMatch = additionalContext.match(/Business Name:?\s*([^,]+)/i);
    const bioMatch = additionalContext.match(/Bio:?\s*([^,]+)/i);
    const accountMatch = additionalContext.match(/Account Name:?\s*([^,]+)/i);
    
    if (businessMatch || bioMatch || accountMatch) {
      accountInfo = 'ACCOUNT INFORMATION:\n';
      if (businessMatch) accountInfo += `Business Name: ${businessMatch[1].trim()}\n`;
      if (bioMatch) accountInfo += `Account Bio: ${bioMatch[1].trim()}\n`;
      if (accountMatch) accountInfo += `Account Name: ${accountMatch[1].trim()}\n`;
      
      console.log('--- Extracted Account Information ---');
      console.log(accountInfo);
    }
  }
  
  const prompt = `
    Generate a compelling social media caption for the following context:
    
    IMAGE DESCRIPTION: ${imageContext}
    TONE/STYLE: ${toneStyle}
    PLATFORM: ${targetPlatform}
    ${accountInfo ? accountInfo : ''}
    ${additionalContext && !accountInfo ? `ADDITIONAL CONTEXT: ${additionalContext}` : ''}
    
    Please provide a creative, engaging caption that would resonate with the audience on ${targetPlatform}.
    Include appropriate hashtags if suitable for the platform.
  `;
  
  return generateTextContent(prompt);
}

/**
 * Generate trending hashtags related to a specific topic
 * @param topic The main topic to generate hashtags for
 * @param count Number of hashtags to generate (default 10)
 * @returns List of trending hashtags
 */
export async function generateTrendingHashtags(topic: string, count: number = 10): Promise<string[]> {
  const prompt = `
    Generate ${count} trending hashtags related to: ${topic}
    
    Please return only the hashtags (including the # symbol), one per line, with no additional text.
    Make them relevant, popular, and suitable for social media use.
  `;
  
  const response = await generateTextContent(prompt);
  return response
    .split('\n')
    .map(tag => tag.trim())
    .filter(tag => tag.startsWith('#'))
    .slice(0, count);
}

/**
 * Generate post ideas for content creation
 * @param niche The content niche or industry
 * @param count Number of ideas to generate (default 5)
 * @returns List of content post ideas
 */
export async function generateContentIdeas(niche: string, count: number = 5): Promise<string[]> {
  const prompt = `
    Generate ${count} engaging content post ideas for the following niche: ${niche}
    
    For each idea, provide:
    1. A brief title/concept
    2. A short description of what the content would include
    
    Make the ideas specific, actionable, and optimized for engagement.
  `;
  
  const response = await generateTextContent(prompt);
  return response
    .split('\n\n')
    .filter(idea => idea.trim().length > 0)
    .slice(0, count);
}

/**
 * Analyze an image description and suggest visual enhancements
 * @param imageDescription Description of the current image
 * @returns Suggestions for improving the visual content
 */
export async function analyzeImageContent(base64Image: string, mimeType:string): Promise<string> {
  try {
    const model = getGeminiModel(DEFAULT_MODEL);
    const result = await model.generateContent([
        {
          inlineData: {
            data: base64Image,
            mimeType: mimeType,
          },
        },
        {
          text: 'Describe this image (short and to the point)'
        },
    ]);
    const response = result.response;
    const text = response.text();
    return text.trim();
  } catch(error) {
    console.error('Error analyzing image content:', error);
    throw new Error('Failed to analyze image content');
  }
}