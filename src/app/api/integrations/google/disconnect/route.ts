import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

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

    await prisma.thirdPartyIntegration.deleteMany({
      where: {
        workspaceId,
        platform: 'google-drive',
      },
    });

    logger.info(`[Google Disconnect] Google integration disconnected for workspace ${workspaceId}`);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    logger.error('[Google Disconnect] Error disconnecting', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
