import fs from 'fs';

export type InstagramMediaMetrics = {
  likes: number;
  comments: number;
  shares: number;
  saved: number;
  impressions: number;
  reach: number;
  views: number;
  engagementRate: number;
};

export async function fetchInstagramPostAnalytics(
  externalPostId: string,
  accessToken: string
): Promise<InstagramMediaMetrics> {
  const metrics: InstagramMediaMetrics = {
    likes: 0,
    comments: 0,
    shares: 0,
    saved: 0,
    impressions: 0,
    reach: 0,
    views: 0,
    engagementRate: 0,
  };

  try {
    // Check if bypass token
    if (accessToken === 'mock_bypass_token' || externalPostId.startsWith('mock_')) {
      // Return realistic mock data
      const randomMultiplier = Math.floor(Math.random() * 10) + 1;
      return {
        likes: 124 * randomMultiplier,
        comments: 24 * randomMultiplier,
        shares: 12 * randomMultiplier,
        saved: 8 * randomMultiplier,
        impressions: 1200 * randomMultiplier,
        reach: 850 * randomMultiplier,
        views: 950 * randomMultiplier,
        engagementRate: parseFloat((Math.random() * 5 + 3).toFixed(1)),
      };
    }

    const isIgToken = accessToken.startsWith('IGA') || accessToken.startsWith('IGQ');
    const baseUrl = isIgToken ? 'https://graph.instagram.com/v20.0' : 'https://graph.facebook.com/v20.0';

    // 1. Fetch base media object for basic stats (like_count, comments_count, etc.)
    const mediaUrl = `${baseUrl}/${externalPostId}?fields=like_count,comments_count,media_type&access_token=${accessToken}`;
    const mediaRes = await fetch(mediaUrl);
    if (!mediaRes.ok) {
      const errorText = await mediaRes.text();
      fs.appendFileSync('instagram_error.log', `${new Date().toISOString()} - Media fetch error: ${errorText}\n`);
      return metrics;
    }
    const mediaData = await mediaRes.json();
    
    metrics.likes = mediaData.like_count || 0;
    metrics.comments = mediaData.comments_count || 0;
    
    // Determine metrics to query based on media_type
    // IMAGE, VIDEO, CAROUSEL_ALBUM
    let insightMetrics = 'impressions,reach,saved';
    if (mediaData.media_type === 'VIDEO') {
      // Reels support plays, reach, shares, saved. Standard videos support impressions, reach, saved.
      insightMetrics = 'plays,reach,shares,saved';
    }

    // 2. Fetch insights
    let insightsUrl = `${baseUrl}/${externalPostId}/insights?metric=${insightMetrics}&access_token=${accessToken}`;
    let insightsRes = await fetch(insightsUrl);
    
    // Fallback if the query failed (e.g. because of metric mismatch for Reels vs Standard Videos, or carousel quirks)
    if (!insightsRes.ok) {
      if (mediaData.media_type === 'VIDEO') {
        insightMetrics = 'impressions,reach,saved';
      } else {
        insightMetrics = 'reach,saved';
      }
      insightsUrl = `${baseUrl}/${externalPostId}/insights?metric=${insightMetrics}&access_token=${accessToken}`;
      insightsRes = await fetch(insightsUrl);
    }

    if (insightsRes.ok) {
      const insightsData = await insightsRes.json();
      
      // Parse insights data
      if (insightsData.data && Array.isArray(insightsData.data)) {
        insightsData.data.forEach((insight: any) => {
          const value = insight.values?.[0]?.value || 0;
          switch (insight.name) {
            case 'impressions':
              metrics.impressions = value;
              break;
            case 'reach':
              metrics.reach = value;
              break;
            case 'saved':
              metrics.saved = value;
              break;
            case 'shares':
              metrics.shares = value;
              break;
            case 'plays': // Reel plays or video plays
              metrics.views = value;
              break;
          }
        });
      }
    } else {
      const errorText = await insightsRes.text();
      fs.appendFileSync('instagram_error.log', `${new Date().toISOString()} - Insights fetch error: ${errorText}\n`);
    }

    // If views wasn't set by plays (maybe it's an image), fallback to impressions
    if (metrics.views === 0 && metrics.impressions > 0) {
      metrics.views = metrics.impressions;
    }

    // Calculate Engagement Rate (likes + comments + shares + saved) / reach * 100
    const totalEngagement = metrics.likes + metrics.comments + metrics.shares + metrics.saved;
    if (metrics.reach > 0) {
      metrics.engagementRate = parseFloat(((totalEngagement / metrics.reach) * 100).toFixed(2));
    } else if (metrics.impressions > 0) {
      metrics.engagementRate = parseFloat(((totalEngagement / metrics.impressions) * 100).toFixed(2));
    } else {
      metrics.engagementRate = 0;
    }

    return metrics;
  } catch (error) {
    fs.appendFileSync('instagram_error.log', `${new Date().toISOString()} - Analytics generic error: ${error}\n`);
    return metrics;
  }
}
