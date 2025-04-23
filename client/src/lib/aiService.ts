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
export async function analyzeImage(imageDescription: string): Promise<string> {
  try {
    const response = await axios.post('/api/ai/analyze-image', {
      imageDescription
    });
    return response.data.analysis;
  } catch (error) {
    console.error('Error analyzing image:', error);
    throw new Error('Failed to analyze image');
  }
}