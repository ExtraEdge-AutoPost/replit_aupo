import { log } from '../vite';

/**
 * Predefined trending keywords for demonstration
 * In a production environment, these would come from an actual API
 */
const TRENDING_KEYWORDS = [
  '압구정',
  '레이어드컷',
  '여성 레이어드컷',
  '남성 히피펌',
  'C컬',
  '남주혁 머리',
  '바바샵',
  '글램웨이브',
  '발레아쥬',
  '단발머리',
  '긴머리',
  '숏컷',
  '히피펌',
  '볼륨매직',
  '애즈펌',
  '가르마펌',
  '옴브레',
  '투블럭',
  '쉐도우펌',
  '포마드컷'
];

/**
 * Number of trending keywords to return in response
 */
const TRENDING_COUNT = 10;

/**
 * Simulated API delay in milliseconds
 */
const SIMULATED_DELAY = 300;

/**
 * Get a randomized list of trending keywords
 * This simulates fetching from an actual trending API
 * @returns Promise resolving to an array of trending keywords
 */
export async function getTrendingKeywords(): Promise<string[]> {
  try {
    log('Fetching trending keywords...');
    
    // Simulate API delay for more realistic behavior
    await new Promise(resolve => setTimeout(resolve, SIMULATED_DELAY));
    
    // Randomly shuffle the array and take first N items to simulate changing trends
    const shuffled = [...TRENDING_KEYWORDS].sort(() => Math.random() - 0.5);
    const trendingSearches = shuffled.slice(0, TRENDING_COUNT);
    
    log(`Retrieved ${trendingSearches.length} trending keywords`);
    
    return trendingSearches;
  } catch (error) {
    log(`Error fetching trending keywords: ${error instanceof Error ? error.message : String(error)}`);
    // Return a subset of keywords as fallback
    return TRENDING_KEYWORDS.slice(0, 5);
  }
}