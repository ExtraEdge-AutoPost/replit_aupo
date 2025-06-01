import { Router, Request, Response } from 'express';
import { getTrendingKeywords } from '../utils/trends';
import Parser from 'rss-parser';
import { log } from '../vite';
const router: Router = Router();
const parser: Parser = new Parser();
interface TrendItem {
  title?: string;
  link?: string;
}

/**
 * GET /api/trending-keywords
 * Returns a list of trending keywords for content creation
 */
router.get('/trending-keywords', async (req: Request, res: Response) => {
  try {
    const keywords = await getTrendingKeywords();
    res.json({
      success: true,
      keywords
    });
  } catch (error) {
    console.error('Error fetching trending keywords:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch trending keywords'
    });
  }
});

router.get('/trending-google', async (req: Request, res: Response) => {
  try {
    const feed = await parser.parseURL('https://trends.google.co.kr/trending/rss?geo=KR');
    const trends: TrendItem[] = feed.items.map(item => ({
      title: item.title,
      link: item.link,
    }));
    
    const keywords = trends.map(item => item.title).filter(Boolean);
    log(`Fetched trending keywords:, ${keywords}`);
    res.json({success: true, keywords}); 
  } catch (error) {
    console.error('Error fetching trending keywords:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch trending keywords'
    });
  }
});

export default router;