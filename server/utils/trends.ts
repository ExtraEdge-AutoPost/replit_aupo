import axios from 'axios';

export async function getTrendingKeywords() {
  try {
    console.log('Fetching trending keywords from Google Trends...');
    
    // Google Trends API endpoint for daily trends in Korea
    const response = await axios.get('https://trends.google.com/trends/api/dailytrends', {
      params: {
        hl: 'ko-KR',
        tz: '-540', // Korea timezone
        geo: 'KR',
        ns: '15'
      }
    });

    console.log('Received response from Google Trends');
    
    // The response is in a special format, we need to clean it
    const data = response.data.replace(")]}'", "");
    const jsonData = JSON.parse(data);
    
    // Extract trending searches
    const trendingSearches = jsonData.default.trendingSearchesDays[0].trendingSearches
      .map((item: any) => item.title.query)
      .slice(0, 20); // Get top 20 trending searches

    console.log('Extracted trending searches:', trendingSearches);
    
    return trendingSearches;
  } catch (error) {
    console.error('Error fetching trending keywords:', error);
    throw error;
  }
} 