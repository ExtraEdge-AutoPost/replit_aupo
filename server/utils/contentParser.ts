/**
 * Utility for parsing tagged content in captions
 */

/**
 * Extract content from custom HTML-like tags in the given text
 * @param text The text containing tagged content
 * @param tagName The name of the tag to extract content from
 * @returns The content inside the tags, or empty string if not found
 */
export function extractTagContent(text: string, tagName: string): string {
  if (!text) return '';
  
  const regex = new RegExp(`<${tagName}>([\\s\\S]*?)<\/${tagName}>`, 'i');
  const match = text.match(regex);
  
  return match ? match[1].trim() : '';
}

/**
 * Parse caption content and extract headine, main_content, and hashtags
 * @param caption The full caption text with tags
 * @returns Object containing extracted parts
 */
export function parseTaggedContent(caption: string): {
  headline: string;
  main_content: string;
  hashtags: string;
  fullCaption: string;
} {
  if (!caption) {
    return {
      headline: '',
      main_content: '',
      hashtags: '',
      fullCaption: '',
    };
  }

  const headline = extractTagContent(caption, 'headline');
  const main_content = extractTagContent(caption, 'main_content');
  const hashtags = extractTagContent(caption, 'hashtags');
  
  // Reformat the caption without the tags
  let fullCaption = '';
  
  if (headline) {
    fullCaption += headline + '\n\n';
  }
  
  if (main_content) {
    fullCaption += main_content + '\n\n';
  }
  
  if (hashtags) {
    fullCaption += hashtags;
  }
  
  return {
    headline,
    main_content,
    hashtags,
    fullCaption: fullCaption.trim(),
  };
}