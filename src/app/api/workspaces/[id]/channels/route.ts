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

export async function DELETE(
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
    ]);

    if (!allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const channelId = searchParams.get('channelId');

    if (!channelId) {
      return NextResponse.json({ error: 'Missing channelId parameter' }, { status: 400 });
    }

    // Verify channel belongs to this workspace
    const channel = await prisma.socialChannel.findFirst({
      where: { id: channelId, workspaceId },
    });

    if (!channel) {
      return NextResponse.json({ error: 'Channel not found in this workspace' }, { status: 404 });
    }

    // Delete channel
    await prisma.socialChannel.delete({
      where: { id: channelId },
    });

    // Invalidate cache
    const cacheKey = `channels-${workspaceId}`;
    apiCache.delete(cacheKey);

    return NextResponse.json({ success: true, message: 'Channel disconnected successfully' });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
