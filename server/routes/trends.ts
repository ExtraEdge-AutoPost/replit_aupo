import { Router, Request, Response } from 'express';
import { getTrendingKeywords } from '../utils/trends';

const router: Router = Router();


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


export default router;