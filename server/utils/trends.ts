import axios from 'axios';

// Predefined trending keywords for demonstration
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

export async function getTrendingKeywords() {
  try {
    console.log('Fetching trending keywords...');
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Randomly shuffle the array and take first 10 items to simulate changing trends
    const shuffled = [...TRENDING_KEYWORDS].sort(() => Math.random() - 0.5);
    const trendingSearches = shuffled.slice(0, 10);
    
    console.log('Trending searches:', trendingSearches);
    
    return trendingSearches;
  } catch (error) {
    console.error('Error fetching trending keywords:', error);
    throw error;
  }
} 