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

    if (!integration) {
      return NextResponse.json({ connected: false });
    }

    let accessToken = integration.accessToken;
    const expiresAt = integration.expiresAt;

    // Check if expired or expiring within 5 minutes
    const isExpiring = expiresAt && (new Date(expiresAt).getTime() - Date.now() < 5 * 60 * 1000);

    if (isExpiring && integration.refreshToken) {
      logger.info(`[Canva Check] Access token expiring soon. Refreshing for workspace ${workspaceId}...`);
      try {
        const refreshRes = await fetch('https://api.canva.com/rest/v1/oauth/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: process.env.CANVA_CLIENT_ID || process.env.CANVA_APP_ID || process.env.NEXT_PUBLIC_CANVA_APP_ID || '',
            client_secret: process.env.CANVA_CLIENT_SECRET || '',
            refresh_token: integration.refreshToken,
            grant_type: 'refresh_token',
          }),
        });

        if (refreshRes.ok) {
          const data = await refreshRes.json();
          const newAccessToken = data.access_token;
          const expiresIn = data.expires_in;
          const newExpiresAt = new Date(Date.now() + expiresIn * 1000);

          // Update integration in DB
          const updatedIntegration = await prisma.thirdPartyIntegration.update({
            where: { id: integration.id },
            data: {
              accessToken: newAccessToken,
              expiresAt: newExpiresAt,
              ...(data.refresh_token ? { refreshToken: data.refresh_token } : {}),
            },
          });

          accessToken = updatedIntegration.accessToken;
          logger.info(`[Canva Check] Successfully refreshed Canva access token for workspace ${workspaceId}`);
        } else {
          const errText = await refreshRes.text();
          logger.error(`[Canva Check] Failed to refresh Canva access token: ${errText}`);
          return NextResponse.json({ connected: false });
        }
      } catch (err) {
        logger.error('[Canva Check] Error during token refresh', err);
      }
    }

    return NextResponse.json({
      connected: true,
      accessToken,
      username: integration.username,
    });
  } catch (error: any) {
    logger.error('[Canva Check] Error checking integration', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
