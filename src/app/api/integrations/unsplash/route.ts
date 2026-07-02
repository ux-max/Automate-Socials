import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    // 1. Authenticate user
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      logger.warn('[Unsplash Proxy] Unauthorized access attempt');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const query = searchParams.get('query');
    const page = searchParams.get('page') || '1';
    const perPage = searchParams.get('per_page') || '20';

    if (!query) {
      return NextResponse.json({ error: 'Query parameter is required' }, { status: 400 });
    }

    const unsplashAccessKey = process.env.UNSPLASH_ACCESS_KEY;
    if (!unsplashAccessKey) {
      logger.error('[Unsplash Proxy] UNSPLASH_ACCESS_KEY is not configured in .env.local');
      return NextResponse.json({ error: 'Unsplash integration is not configured' }, { status: 501 });
    }

    // 2. Fetch from Unsplash API
    const unsplashUrl = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&page=${page}&per_page=${perPage}`;
    const response = await fetch(unsplashUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Client-ID ${unsplashAccessKey}`,
      },
    });

    if (!response.ok) {
      const errText = await response.text();
      logger.error(`[Unsplash Proxy] Unsplash API returned error: ${response.status} - ${errText}`);
      return NextResponse.json({ error: 'Failed to fetch from Unsplash API' }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    logger.error('[Unsplash Proxy] Search failed', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
