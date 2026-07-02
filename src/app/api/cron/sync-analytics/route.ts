import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { fetchInstagramPostAnalytics } from '@/lib/instagram-analytics';
import { fetchFacebookAnalytics, fetchFacebookPostAnalytics } from '@/lib/facebook';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  return POST(request);
}

const globalForSync = global as typeof globalThis & {
  lastSyncAnalyticsTime?: number;
  lastSyncAnalyticsMap?: Map<string, number>;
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
    if (!globalForSync.lastSyncAnalyticsMap) {
      globalForSync.lastSyncAnalyticsMap = new Map();
    }

    // Apply throttling (workspace-specific if workspaceId provided, otherwise global)
    if (workspaceId) {
      const lastSync = globalForSync.lastSyncAnalyticsMap.get(workspaceId) || 0;
      if (!force && (now - lastSync < SYNC_THROTTLE_MS)) {
        console.log(`[Sync Analytics] Skipped for workspace ${workspaceId} due to throttling (less than 5 minutes since last sync)`);
        return NextResponse.json({ success: true, message: 'Sync throttled for workspace' });
      }
      globalForSync.lastSyncAnalyticsMap.set(workspaceId, now);
    } else {
      const lastSync = globalForSync.lastSyncAnalyticsTime || 0;
      if (!force && (now - lastSync < SYNC_THROTTLE_MS)) {
        console.log('[Sync Analytics] Skipped global sync due to throttling (less than 5 minutes since last sync)');
        return NextResponse.json({ success: true, message: 'Global sync throttled' });
      }
      globalForSync.lastSyncAnalyticsTime = now;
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
          url: `${targetAppUrl.replace(/\/$/, '')}/api/cron/sync-analytics?workspaceId=${w.id}`,
          body: {},
        }).catch(err => {
          console.error(`[Cron Queue] Failed to queue sync-analytics for workspace ${w.id}:`, err);
        })
      );
      await Promise.all(promises);

      return NextResponse.json({ 
        success: true, 
        message: `Dispatched parallel sync-analytics jobs for ${workspaces.length} workspaces.` 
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

        // Fetch real-time analytics from Instagram
        const metrics = await fetchInstagramPostAnalytics(
          instagramPostId,
          instagramChannel.accessToken
        );

        // Also fetch and update the latest profile picture
        try {
          const profileRes = await fetch(`https://graph.facebook.com/v20.0/${instagramChannel.platformId}?fields=profile_picture_url&access_token=${instagramChannel.accessToken}`);
          if (profileRes.ok) {
            const profileData = await profileRes.json();
            if (profileData.profile_picture_url && profileData.profile_picture_url !== instagramChannel.profilePic) {
              await prisma.socialChannel.update({
                where: { id: instagramChannel.id },
                data: { profilePic: profileData.profile_picture_url }
              });
            }
          }
        } catch (e) {
          console.error('Failed to sync profile picture in background:', e);
        }

        // Upsert the PostAnalytics record
        await prisma.postAnalytics.upsert({
          where: {
            postId_channelId: {
              postId: post.id,
              channelId: instagramChannel.id,
            },
          },
          update: {
            likes: metrics.likes,
            comments: metrics.comments,
            shares: metrics.shares,
            saved: metrics.saved,
            impressions: metrics.impressions,
            reach: metrics.reach,
            views: metrics.views,
            engagementRate: metrics.engagementRate,
            lastSyncedAt: new Date(),
          },
          create: {
            postId: post.id,
            channelId: instagramChannel.id,
            likes: metrics.likes,
            comments: metrics.comments,
            shares: metrics.shares,
            saved: metrics.saved,
            impressions: metrics.impressions,
            reach: metrics.reach,
            views: metrics.views,
            engagementRate: metrics.engagementRate,
          },
        });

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

        const metrics = await fetchFacebookPostAnalytics(facebookPostId, facebookChannel.accessToken);
        
        // Facebook Insights specific metrics mapping
        const totalEngagements = metrics.likes + metrics.comments + metrics.shares;
        const engagementRate = metrics.impressions > 0 
          ? Number(((totalEngagements / metrics.impressions) * 100).toFixed(2)) 
          : 0.0;

        await prisma.postAnalytics.upsert({
          where: {
            postId_channelId: {
              postId: post.id,
              channelId: facebookChannel.id,
            },
          },
          update: {
            likes: metrics.likes,
            comments: metrics.comments,
            shares: metrics.shares,
            impressions: metrics.impressions,
            reach: metrics.reach,
            views: metrics.impressions,
            engagementRate: engagementRate,
            lastSyncedAt: new Date(),
          },
          create: {
            postId: post.id,
            channelId: facebookChannel.id,
            likes: metrics.likes,
            comments: metrics.comments,
            shares: metrics.shares,
            saved: 0,
            impressions: metrics.impressions,
            reach: metrics.reach,
            views: metrics.impressions,
            engagementRate: engagementRate,
            lastSyncedAt: new Date(),
          }
        });

        syncCount++;
      }
    }

    return NextResponse.json({ success: true, synced: syncCount });
  } catch (error: any) {
    console.error('Analytics Sync Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
