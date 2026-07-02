import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const workspaceId = params.id;

    // Verify workspace access
    const workspace = await prisma.workspace.findFirst({
      where: {
        id: workspaceId,
        members: { some: { userId: user.id } }
      },
      include: {
        channels: true
      }
    });

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    // Trigger async sync of comments if URL is configured
    if (process.env.NEXT_PUBLIC_APP_URL) {
      fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/cron/sync-comments?workspaceId=${workspaceId}`, { method: 'POST' }).catch(console.error);
    }

    // Fetch published posts and comments in parallel
    const channelIds = workspace.channels.map((c: any) => c.id);
    const [posts, comments] = await Promise.all([
      prisma.post.findMany({
        where: { workspaceId, status: 'PUBLISHED' },
        orderBy: { createdAt: 'desc' },
        include: { analytics: true },
      }),
      prisma.comment.findMany({
        where: { channelId: { in: channelIds } },
        include: { replies: { orderBy: { createdAt: 'asc' } } },
        orderBy: { createdAt: 'desc' }
      })
    ]);

    // Map comments to posts
    const communityData = posts.map((post: any) => {
      // Find the specific comments for this post
      const postComments = comments.filter((c: any) => c.externalPostId === post.externalPostId);
      
      // Determine the platforms
      let platforms = ['unknown'];
      if (post.externalPostId) {
        if (post.externalPostId.startsWith('{')) {
          try {
            platforms = Object.keys(JSON.parse(post.externalPostId));
          } catch (e) {}
        } else {
          platforms = ['linkedin'];
        }
      }

      return {
        id: post.id,
        content: post.text,
        image: post.mediaUrls[0] || null,
        timestamp: post.createdAt,
        platform: platforms[0],
        channelIds: post.channelIds,
        analytics: post.analytics,
        comments: postComments
      };
    });

    return NextResponse.json(communityData);
  } catch (error: any) {
    console.error('[GET /api/workspaces/[id]/community] Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch community data', details: error.message },
      { status: 500 }
    );
  }
}
