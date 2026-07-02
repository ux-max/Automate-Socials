import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's workspace
    const user = await prisma.user.findUnique({
      where: { id: authUser.id },
      include: {
        memberships: {
          include: {
            workspace: true,
          },
        },
      },
    });

    if (!user || user.memberships.length === 0) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    const workspaceId = user.memberships[0].workspaceId;

    // Retrieve the Canva integration
    const integration = await prisma.thirdPartyIntegration.findUnique({
      where: {
        workspaceId_platform: {
          workspaceId,
          platform: 'canva',
        },
      },
    });

    if (!integration || !integration.accessToken) {
      return NextResponse.json({ error: 'Canva not connected' }, { status: 400 });
    }

    const accessToken = integration.accessToken;

    // Build query URL
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('query') || '';
    const continuation = searchParams.get('continuation') || '';

    const fetchUrl = new URL('https://api.canva.com/rest/v1/designs');
    if (query) fetchUrl.searchParams.append('query', query);
    if (continuation) fetchUrl.searchParams.append('continuation', continuation);
    fetchUrl.searchParams.append('ownership', 'any');

    logger.info(`[Canva Designs] Fetching designs from Canva API: ${fetchUrl.toString()}`);

    const response = await fetch(fetchUrl.toString(), {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      logger.error(`[Canva Designs] Failed to fetch designs: ${response.status} - ${errorText}`);
      return NextResponse.json({ error: 'Failed to fetch designs from Canva API' }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    logger.error('[Canva Designs] List designs failed', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
