import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import { checkWorkspaceRole } from '@/lib/rbac';
import { apiCache } from '@/lib/api-cache';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const workspaceId = params.id;
    const { allowed } = await checkWorkspaceRole(authUser.id, workspaceId, [
      'OWNER',
      'ADMIN',
      'EDITOR',
      'VIEWER',
    ]);

    if (!allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const cacheKey = `channels-${workspaceId}`;
    let channels = apiCache.get<any[]>(cacheKey);

    if (!channels) {
      channels = await prisma.socialChannel.findMany({
        where: { workspaceId },
        orderBy: { createdAt: 'asc' },
      });
      apiCache.set(cacheKey, channels, 30000); // Cache for 30 seconds
    }

    return NextResponse.json({ success: true, channels });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
