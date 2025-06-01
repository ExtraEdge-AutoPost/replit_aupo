import { log } from '../vite';
import Parser from 'rss-parser';


const parser: Parser = new Parser();
interface TrendItem {
  title: string;
  link: string;
}

// --- Constants --- //

/**
 * Source list of predefined trending keywords for demonstration.
 * In a production environment, this data should be fetched from an external API or database.
 */
const PREDEFINED_TRENDING_KEYWORDS: string[] = [
  '압구정',        // Apgujeong (District in Seoul)
  '레이어드컷',    // Layered Cut (Hair style)
  '여성 레이어드컷', // Women's Layered Cut
  '남성 히피펌',   // Men's Hippie Perm
  'C컬',           // C Curl (Hair style)
  '남주혁 머리',   // Nam Joo-hyuk Hair (Celebrity style)
  '바바샵',        // Barbershop
  '글램웨이브',    // Glam Wave (Hair style)
  '발레아쥬',      // Balayage (Hair coloring technique)
  '단발머리',      // Bob Cut / Short Hair
  '긴머리',        // Long Hair
  '숏컷',          // Short Cut
  '히피펌',        // Hippie Perm
  '볼륨매직',      // Volume Magic Straight Perm
  '애즈펌',        // As Perm (Hair style)
  '가르마펌',      // Parted Perm (Hair style)
  '옴브레',        // Ombre (Hair coloring technique)
  '투블럭',        // Two-Block Cut (Hair style)
  '쉐도우펌',      // Shadow Perm (Hair style)
  '포마드컷'       // Pomade Cut (Hair style)
];

/**
 * Number of trending keywords to return in the API response.
 */
const TRENDING_COUNT = 10;

/**
 * Number of fallback keywords to return if fetching fails.
 */
const FALLBACK_COUNT = 5;

/**
 * Simulated API delay in milliseconds to mimic network latency.
 */
const SIMULATED_DELAY_MS = 300;

// --- Functions --- //

/**
 * Simulates fetching and returning a randomized list of trending keywords.
 * 
 * In a real application, this function would interact with a trending keywords API.
 * Currently, it shuffles a predefined list and simulates a network delay.
 * 
 * @returns Promise resolving to an array of trending keywords.
 */
export async function getTrendingKeywords(): Promise<string[]> {
  // const operation = 'getTrendingKeywords';
  // log(`[${operation}] Starting fetch...`);
  
  // try {
  //   // Simulate API delay
  //   log(`[${operation}] Simulating API delay of ${SIMULATED_DELAY_MS}ms.`);
  //   await new Promise(resolve => setTimeout(resolve, SIMULATED_DELAY_MS));
    
  //   // Randomly shuffle the predefined array and select the top N keywords
  //   // The spread operator `[...]` creates a shallow copy before sorting
  //   const shuffledKeywords = [...PREDEFINED_TRENDING_KEYWORDS].sort(() => Math.random() - 0.5);
  //   const trendingKeywords = shuffledKeywords.slice(0, TRENDING_COUNT);
    
  //   log(`[${operation}] Successfully retrieved ${trendingKeywords.length} trending keywords.`);
  //   return trendingKeywords;

  // } catch (error) {
  //   const errorMessage = error instanceof Error ? error.message : String(error);
  //   log(`[${operation}] Error fetching trending keywords: ${errorMessage}`, 'error'); // Use log function with error level
    
  //   // Provide a fallback list in case of errors
  //   log(`[${operation}] Providing fallback list of ${FALLBACK_COUNT} keywords.`);
  //   return PREDEFINED_TRENDING_KEYWORDS.slice(0, FALLBACK_COUNT);
  // }
  const feed = await parser.parseURL('https://trends.google.co.kr/trending/rss?geo=KR');
  const trends: TrendItem[] = feed.items.map(item => ({
    title: item.title ?? "",
    link: item.link ?? "",
  }));

  const keywords = trends.map(item => item.title);
  return keywords;
}

// Note: The `log` function imported from '../vite' might need adjustment
// to handle different log levels (e.g., info, error, warn) if not already supported.
// Example modification in vite.ts could be:
// export function log(message: string, source = "express", level: 'info' | 'error' | 'warn' = 'info') { ... }