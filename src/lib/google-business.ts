import fs from 'fs';
import { fetchWithRetry } from './retry';

// --- MOCK DATA ---
const MOCK_REVIEWS = [
  {
    name: 'accounts/123/locations/456/reviews/mock1',
    reviewId: 'mock1',
    reviewer: { displayName: 'John Doe' },
    starRating: 'FIVE',
    comment: 'Great service! Highly recommended.',
    createTime: new Date().toISOString(),
    updateTime: new Date().toISOString(),
    reviewReply: null
  },
  {
    name: 'accounts/123/locations/456/reviews/mock2',
    reviewId: 'mock2',
    reviewer: { displayName: 'Jane Smith' },
    starRating: 'FOUR',
    comment: 'Good experience, but could be better.',
    createTime: new Date(Date.now() - 86400000).toISOString(),
    updateTime: new Date(Date.now() - 86400000).toISOString(),
    reviewReply: { comment: 'Thank you for your feedback!' }
  }
];

export async function fetchGoogleLocations(accessToken: string): Promise<any[]> {
  try {
    if (accessToken === 'mock_bypass_token' || process.env.NODE_ENV === 'development') {
      return [{ name: 'accounts/mock/locations/mock-location-id', title: 'Mock Business Location' }];
    }

    const res = await fetchWithRetry('https://mybusinessbusinessinformation.googleapis.com/v1/accounts?readMask=name', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    
    let allLocations: any[] = [];
    // For simplicity, just fetching locations for the first account
    if (data.accounts && data.accounts.length > 0) {
      const accountName = data.accounts[0].name;
      const locRes = await fetchWithRetry(`https://mybusinessbusinessinformation.googleapis.com/v1/${accountName}/locations?readMask=name,title`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (locRes.ok) {
        const locData = await locRes.json();
        allLocations = locData.locations || [];
      }
    }
    return allLocations;
  } catch (error) {
    fs.appendFileSync('google_error.log', `${new Date().toISOString()} - Fetch locations error: ${error}\n`);
    return [];
  }
}

function parseGoogleDate(dateStr?: string | null) {
  if (!dateStr) return undefined;
  const parts = dateStr.split('-');
  if (parts.length !== 3) return undefined;
  return {
    year: parseInt(parts[0], 10),
    month: parseInt(parts[1], 10),
    day: parseInt(parts[2], 10)
  };
}

function parseGoogleTime(timeStr?: string | null) {
  if (!timeStr) return undefined;
  const parts = timeStr.split(':');
  if (parts.length < 2) return undefined;
  return {
    hours: parseInt(parts[0], 10),
    minutes: parseInt(parts[1], 10),
    seconds: parts[2] ? parseInt(parts[2], 10) : 0,
    nanos: 0
  };
}

export async function publishGooglePost(
  locationName: string, 
  postData: {
    summary: string;
    topicType: 'STANDARD' | 'EVENT' | 'OFFER';
    mediaUrls?: string[];
    offer?: { 
      couponCode?: string; 
      termsConditions?: string;
      startDate?: string;
      startTime?: string;
      endDate?: string;
      endTime?: string;
    };
    event?: { 
      title?: string;
      startDate?: string;
      startTime?: string;
      endDate?: string;
      endTime?: string;
    };
    cta?: {
      ctaType?: string;
      ctaUrl?: string;
    };
  }, 
  accessToken: string
) {
  try {
    if (accessToken === 'mock_bypass_token' || process.env.NODE_ENV === 'development') {
      return { name: `${locationName}/localPosts/mock-post-id`, state: 'LIVE' };
    }

    const payload: any = {
      languageCode: 'en-US',
      summary: postData.summary,
      topicType: postData.topicType,
    };

    if (postData.mediaUrls && postData.mediaUrls.length > 0) {
      payload.media = postData.mediaUrls.map((url) => ({
        mediaFormat: 'PHOTO',
        sourceUrl: url,
      }));
    }

    if (postData.topicType === 'OFFER' && postData.offer) {
      payload.offer = {
        couponCode: postData.offer.couponCode || undefined,
        termsConditions: postData.offer.termsConditions || undefined,
      };

      const startDate = parseGoogleDate(postData.offer.startDate);
      const startTime = parseGoogleTime(postData.offer.startTime);
      const endDate = parseGoogleDate(postData.offer.endDate);
      const endTime = parseGoogleTime(postData.offer.endTime);

      if (startDate || startTime || endDate || endTime) {
        payload.event = {
          title: 'Special Offer',
          schedule: {
            startDate,
            startTime,
            endDate,
            endTime,
          }
        };
      }
    } else if (postData.topicType === 'EVENT' && postData.event) {
      const startDate = parseGoogleDate(postData.event.startDate);
      const startTime = parseGoogleTime(postData.event.startTime);
      const endDate = parseGoogleDate(postData.event.endDate);
      const endTime = parseGoogleTime(postData.event.endTime);

      payload.event = {
        title: postData.event.title || 'Event',
        schedule: {
          startDate,
          startTime,
          endDate,
          endTime,
        }
      };
    }

    if (postData.cta && postData.cta.ctaType && postData.cta.ctaUrl && postData.cta.ctaType !== 'ACTION_TYPE_UNSPECIFIED') {
      payload.callToAction = {
        actionType: postData.cta.ctaType,
        url: postData.cta.ctaUrl,
      };
    }

    const res = await fetchWithRetry(`https://mybusiness.googleapis.com/v4/${locationName}/localPosts`, {
      method: 'POST',
      headers: { 
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) throw new Error(await res.text());
    return await res.json();
  } catch (error) {
    fs.appendFileSync('google_error.log', `${new Date().toISOString()} - Publish post error: ${error}\n`);
    throw error;
  }
}

export async function fetchGoogleReviews(locationName: string, accessToken: string) {
  try {
    if (accessToken === 'mock_bypass_token' || process.env.NODE_ENV === 'development') {
      return MOCK_REVIEWS;
    }

    const res = await fetchWithRetry(`https://mybusiness.googleapis.com/v4/${locationName}/reviews`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    return data.reviews || [];
  } catch (error) {
    fs.appendFileSync('google_error.log', `${new Date().toISOString()} - Fetch reviews error: ${error}\n`);
    return [];
  }
}

export async function replyToGoogleReview(locationName: string, reviewId: string, replyText: string, accessToken: string) {
  try {
    if (accessToken === 'mock_bypass_token' || process.env.NODE_ENV === 'development') {
      return { comment: replyText, updateTime: new Date().toISOString() };
    }

    // Google uses v4 API for reviews (some parts moved to new API but reply is v4/v1)
    // Actually the newer API is mybusiness.googleapis.com/v4/.../reviews/reply
    const res = await fetchWithRetry(`https://mybusiness.googleapis.com/v4/${locationName}/reviews/${reviewId}/reply`, {
      method: 'PUT',
      headers: { 
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ comment: replyText }),
    });

    if (!res.ok) throw new Error(await res.text());
    return await res.json();
  } catch (error) {
    fs.appendFileSync('google_error.log', `${new Date().toISOString()} - Reply review error: ${error}\n`);
    return null;
  }
}

export async function fetchGoogleAnalytics(locationName: string, accessToken: string) {
  try {
    if (accessToken === 'mock_bypass_token' || process.env.NODE_ENV === 'development') {
      return { searchImpressions: Math.floor(Math.random() * 1000), mapsImpressions: Math.floor(Math.random() * 500) };
    }

    // This uses the My Business Performance API v1
    const res = await fetchWithRetry(`https://businessprofileperformance.googleapis.com/v1/${locationName}:fetchMultiDailyMetricsTimeSeries?dailyMetrics=SEARCH_IMPRESSIONS&dailyMetrics=MAPS_IMPRESSIONS`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) throw new Error(await res.text());
    const data = await res.json();
    
    // Process time series data into a sum for simplicity
    let searchImpressions = 0;
    let mapsImpressions = 0;

    const timeSeries = data.multiDailyMetricTimeSeries || [];
    timeSeries.forEach((series: any) => {
      const metric = series.dailyMetric;
      series.dailyMetricTimeSeries?.forEach((dt: any) => {
        const val = dt.timeSeries?.timeSeriesValues?.[0]?.value || 0;
        if (metric === 'SEARCH_IMPRESSIONS') searchImpressions += parseInt(val);
        if (metric === 'MAPS_IMPRESSIONS') mapsImpressions += parseInt(val);
      });
    });

    return { searchImpressions, mapsImpressions };
  } catch (error) {
    fs.appendFileSync('google_error.log', `${new Date().toISOString()} - Fetch analytics error: ${error}\n`);
    return { searchImpressions: 0, mapsImpressions: 0 };
  }
}
