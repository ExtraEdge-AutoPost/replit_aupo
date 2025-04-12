import { Router } from 'express';
import { getTrendingKeywords } from '../utils/trends';

const router = Router();

router.get('/trending-keywords', async (req, res) => {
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