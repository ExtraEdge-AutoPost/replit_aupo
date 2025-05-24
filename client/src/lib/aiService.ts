import axios from 'axios';

/**
 * Generate a social media caption using the Gemini AI
 * @param imageContext Description of the image or content
 * @param toneStyle Desired tone (casual, professional, humorous, etc.)
 * @param targetPlatform Platform for the content (Instagram, Twitter, etc.)
 * @param additionalContext Any additional contextual information
 * @returns Generated caption
 */
export async function generateCaption(
  imageContext: string,
  toneStyle: string = 'casual',
  targetPlatform: string = 'Instagram',
  additionalContext: string = ''
): Promise<string> {
  try {
    const response = await axios.post('/api/ai/generate-caption', {
      imageContext,
      toneStyle,
      targetPlatform,
      additionalContext
    });
    return response.data.caption;
  } catch (error) {
    console.error('Error generating caption:', error);
    throw new Error('Failed to generate caption');
  }
}

/**
 * Generate trending hashtags for a specific topic
 * @param topic Topic to generate hashtags for
 * @param count Number of hashtags to generate
 * @returns Array of generated hashtags
 */
export async function generateHashtags(
  topic: string,
  count: number = 10
): Promise<string[]> {
  try {
    const response = await axios.post('/api/ai/generate-hashtags', {
      topic,
      count
    });
    return response.data.hashtags;
  } catch (error) {
    console.error('Error generating hashtags:', error);
    throw new Error('Failed to generate hashtags');
  }
}

/**
 * Generate content ideas for a specific niche
 * @param niche Content niche or industry
 * @param count Number of ideas to generate
 * @returns Array of generated content ideas
 */
export async function generateContentIdeas(
  niche: string,
  count: number = 5
): Promise<string[]> {
  try {
    const response = await axios.post('/api/ai/generate-content-ideas', {
      niche,
      count
    });
    return response.data.ideas;
  } catch (error) {
    console.error('Error generating content ideas:', error);
    throw new Error('Failed to generate content ideas');
  }
}

/**
 * Analyze image content and get enhancement suggestions
 * @param imageDescription Description of the image content
 * @returns Analysis and suggestions
 */
export async function analyzeImage(base64Image: string, mimeType:string): Promise<string> {
  try {
    const response = await axios.post('/api/ai/analyze-image', {
      base64Image, mimeType
    });
    return response.data.analysis;
  } catch (error) {
    console.error('Error analyzing image:', error);
    throw new Error('Failed to analyze image');
  }
}

/**
 * Generate a social media caption using a collaborative prompt and the Gemini AI
 * @param imageContext Description of the image or content
 * @param collaborativePrompt The collaborative prompt to use as a template
 * @param targetPlatform Social media platform (default: Instagram)
 * @param accountName Account name to replace %subject% variable
 * @param accountBio Account bio to replace %summary% variable
 * @param businessName Business name to replace %business% variable
 * @returns Generated caption
 */
export async function generateCaptionWithCollaborativePrompt(
  imageContext: {base64:string, mimeType:string},
  collaborativePrompt: string = '',
  targetPlatform: string = 'Instagram',
  accountName: string = '',
  accountBio: string = '',
  businessName: string = '',
  selectedKeywords: string[] = [],
): Promise<string> {
  console.log('--- Generating Caption with Collaborative Prompt ---');
  console.log('Inputs:');
  console.log(`  Image Context: ${imageContext.mimeType}`);
  console.log(`  Collaborative Prompt (Template): ${collaborativePrompt}`);
  console.log(`  Target Platform: ${targetPlatform}`);
  console.log(`  Account Name (%subject%): ${accountName}`);
  console.log(`  Account Bio (%summary%): ${accountBio}`);
  console.log(`  Business Name (%business%): ${businessName}`);
  console.log(`  SelectedKeywords : ${selectedKeywords}`);

  try {
    // Instead of sending to /api/ai/generate-caption, we'll use the same endpoint
    // that works well in PostPreview: /api/ai/generate-preview-caption

    const imageDescription = await analyzeImage(imageContext.base64, imageContext.mimeType);
    
    // Create a variables object in the same structure used by PostPreview
    const variables = {
      imageDescription: imageDescription,
      collaborativePrompt: collaborativePrompt,
      targetPlatform: targetPlatform,
      accountName: accountName || '',
      accountBio: accountBio || '',
      businessName: businessName || '',
      selectedKeywords: selectedKeywords.join(", ") || '',
    };
    
    console.log('Using the successful PostPreview approach with variables object:');
    console.log(variables);
    
    // Send the request to generate-preview-caption which is known to work
    const response = await axios.post('/api/ai/generate-preview-caption', {
      variables: variables
    });
    
    console.log('--- Caption Generation Successful ---');
    return response.data.caption;
  } catch (error) {
    console.error('Error generating caption with collaborative prompt:', error);
    console.log('--- Caption Generation Failed ---');
    throw new Error('Failed to generate caption with collaborative prompt');
  }
}