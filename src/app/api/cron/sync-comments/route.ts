import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { fetchInstagramComments } from '@/lib/instagram-comments';
import { fetchFacebookComments } from '@/lib/facebook';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  return POST(request);
}

const globalForSync = global as typeof globalThis & {
  lastSyncCommentsTime?: number;
  lastSyncCommentsMap?: Map<string, number>;
};

const SYNC_THROTTLE_MS = 5 * 60 * 1000; // 5 minutes

export async function POST(request: Request) {
  try {
    // Check for workspaceId and force parameters
    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === 'true';
    const workspaceId = searchParams.get('workspaceId') || undefined;

    const now = Date.now();

    // Initialize map if it doesn't exist
    if (!globalForSync.lastSyncCommentsMap) {
      globalForSync.lastSyncCommentsMap = new Map();
    }

    // Apply throttling (workspace-specific if workspaceId provided, otherwise global)
    if (workspaceId) {
      const lastSync = globalForSync.lastSyncCommentsMap.get(workspaceId) || 0;
      if (!force && (now - lastSync < SYNC_THROTTLE_MS)) {
        console.log(`[Sync Comments] Skipped for workspace ${workspaceId} due to throttling (less than 5 minutes since last sync)`);
        return NextResponse.json({ success: true, message: 'Sync throttled for workspace' });
      }
      globalForSync.lastSyncCommentsMap.set(workspaceId, now);
    } else {
      const lastSync = globalForSync.lastSyncCommentsTime || 0;
      if (!force && (now - lastSync < SYNC_THROTTLE_MS)) {
        console.log('[Sync Comments] Skipped global sync due to throttling (less than 5 minutes since last sync)');
        return NextResponse.json({ success: true, message: 'Global sync throttled' });
      }
      globalForSync.lastSyncCommentsTime = now;
    }

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // If workspaceId is not provided and QStash is configured, queue parallel workspace tasks
    if (!workspaceId && process.env.QSTASH_TOKEN) {
      const workspaces = await prisma.workspace.findMany({
        where: {
          posts: {
            some: {
              status: 'PUBLISHED',
              createdAt: { gte: thirtyDaysAgo },
              externalPostId: { not: null }
            }
          }
        },
        select: { id: true }
      });

      if (workspaces.length === 0) {
        return NextResponse.json({ success: true, message: 'No workspaces to sync' });
      }

      const { Client } = await import('@upstash/qstash');
      const qstashClient = new Client({
        token: process.env.QSTASH_TOKEN || '',
        baseUrl: process.env.QSTASH_URL,
      });

      const targetAppUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      const promises = workspaces.map((w: any) => 
        qstashClient.publishJSON({
          url: `${targetAppUrl.replace(/\/$/, '')}/api/cron/sync-comments?workspaceId=${w.id}`,
          body: {},
        }).catch(err => {
          console.error(`[Cron Queue] Failed to queue sync-comments for workspace ${w.id}:`, err);
        })
      );
      await Promise.all(promises);

      return NextResponse.json({ 
        success: true, 
        message: `Dispatched parallel sync-comments jobs for ${workspaces.length} workspaces.` 
      });
    }

    const postsToSync = await prisma.post.findMany({
      where: {
        status: 'PUBLISHED',
        createdAt: {
          gte: thirtyDaysAgo,
        },
        externalPostId: {
          not: null,
        },
        ...(workspaceId ? { workspaceId } : {})
      },
      include: {
        workspace: {
          include: {
            channels: true
          }
        }
      }
    });

    let syncCount = 0;

    for (const post of postsToSync) {
      if (!post.externalPostId) continue;

      // Find the Instagram channel associated with this post
      const instagramChannel = post.workspace.channels.find(
        (c: any) => c.platform === 'instagram' && post.channelIds.includes(c.id)
      );

      if (instagramChannel) {
        let instagramPostId = post.externalPostId;
        if (post.externalPostId.startsWith('{')) {
          try {
            const parsed = JSON.parse(post.externalPostId);
            if (parsed.instagram) {
              instagramPostId = parsed.instagram;
            } else if (parsed.meta) {
              instagramPostId = parsed.meta;
            } else {
              continue; // No instagram ID found
            }
          } catch (e) {
            console.error('Failed to parse externalPostId', post.externalPostId);
          }
        }

        // Fetch comments from Instagram
        const comments = await fetchInstagramComments(
          instagramPostId,
          instagramChannel.accessToken
        );

        for (const igComment of comments) {
          // Upsert the Comment record
          const commentRecord = await prisma.comment.upsert({
            where: {
              externalCommentId: igComment.id
            },
            update: {
              text: igComment.text,
            },
            create: {
              channelId: instagramChannel.id,
              externalCommentId: igComment.id,
              externalPostId: post.externalPostId, // Link to the original JSON externalPostId
              authorName: igComment.username,
              authorAvatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${igComment.username}`,
              text: igComment.text,
              createdAt: new Date(igComment.timestamp),
            }
          });

          // Sync replies if any
          if (igComment.replies && igComment.replies.data) {
            for (const igReply of igComment.replies.data) {
              const existingReply = await prisma.commentReply.findFirst({
                where: { externalReplyId: igReply.id }
              });

              if (existingReply) {
                await prisma.commentReply.update({
                  where: { id: existingReply.id },
                  data: { text: igReply.text }
                });
              } else {
                await prisma.commentReply.create({
                  data: {
                    commentId: commentRecord.id,
                    text: igReply.text,
                    externalReplyId: igReply.id,
                    createdAt: new Date(igReply.timestamp),
                  }
                });
              }
            }
          }
        }
        syncCount++;
      }

      // Add Facebook syncing
      const facebookChannel = post.workspace.channels.find(
        (c: any) => c.platform === 'facebook' && post.channelIds.includes(c.id)
      );

      if (facebookChannel) {
        let facebookPostId = post.externalPostId;
        if (post.externalPostId.startsWith('{')) {
          try {
            const parsed = JSON.parse(post.externalPostId);
            if (parsed.facebook) facebookPostId = parsed.facebook;
            else continue;
          } catch (e) {}
        }

        const comments = await fetchFacebookComments(facebookPostId, facebookChannel.accessToken);
        
        for (const fbComment of comments) {
          const commentRecord = await prisma.comment.upsert({
            where: { externalCommentId: fbComment.externalCommentId },
            update: { text: fbComment.text },
            create: {
              channelId: facebookChannel.id,
              externalCommentId: fbComment.externalCommentId,
              externalPostId: post.externalPostId,
              authorName: fbComment.authorName,
              authorAvatar: fbComment.authorAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${fbComment.authorName}`,
              text: fbComment.text,
              createdAt: new Date(fbComment.createdAt),
            }
          });

          if (fbComment.replies && fbComment.replies.length > 0) {
            for (const fbReply of fbComment.replies) {
              const existingReply = await prisma.commentReply.findFirst({
                where: { externalReplyId: fbReply.id }
              });

              if (existingReply) {
                await prisma.commentReply.update({
                  where: { id: existingReply.id },
                  data: { text: fbReply.text }
                });
              } else {
                await prisma.commentReply.create({
                  data: {
                    commentId: commentRecord.id,
                    text: fbReply.text,
                    externalReplyId: fbReply.id,
                    createdAt: new Date(fbReply.createdAt),
                  }
                });
              }
            }
          }
        }
        syncCount++;
      }
    }

    return NextResponse.json({ success: true, synced: syncCount });
  } catch (error: any) {
    console.error('Comments Sync Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
