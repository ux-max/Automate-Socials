import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser, createSupabaseServerClient } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate user
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      logger.warn('[Media Download] Unauthorized access attempt');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Parse request payload
    const body = await req.json();
    const { url, filename, fileId, platform } = body;

    if (!url && !fileId) {
      return NextResponse.json({ error: 'URL or fileId is required' }, { status: 400 });
    }

    let downloadUrl = url;
    const headers: Record<string, string> = {};

    if (fileId) {
      // Retrieve user's workspace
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

      // Find the google-drive integration
      const integration = await prisma.thirdPartyIntegration.findUnique({
        where: {
          workspaceId_platform: {
            workspaceId,
            platform: 'google-drive',
          },
        },
      });

      if (!integration || !integration.accessToken) {
        return NextResponse.json({ error: 'Google Drive is not connected' }, { status: 400 });
      }

      let accessToken = integration.accessToken;
      const expiresAt = integration.expiresAt;

      // Auto-refresh if token is expiring within 5 minutes
      const isExpiring = expiresAt && (new Date(expiresAt).getTime() - Date.now() < 5 * 60 * 1000);
      if (isExpiring && integration.refreshToken) {
        try {
          const refreshRes = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              client_id: process.env.GOOGLE_CLIENT_ID!,
              client_secret: process.env.GOOGLE_CLIENT_SECRET!,
              refresh_token: integration.refreshToken,
              grant_type: 'refresh_token',
            }),
          });

          if (refreshRes.ok) {
            const data = await refreshRes.json();
            const updated = await prisma.thirdPartyIntegration.update({
              where: { id: integration.id },
              data: {
                accessToken: data.access_token,
                expiresAt: new Date(Date.now() + data.expires_in * 1000),
                ...(data.refresh_token ? { refreshToken: data.refresh_token } : {}),
              },
            });
            accessToken = updated.accessToken;
          }
        } catch (err) {
          logger.error('[Media Download] Error auto-refreshing token during download', err);
        }
      }

      downloadUrl = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
      headers['Authorization'] = `Bearer ${accessToken}`;
    }

    logger.info(`[Media Download] Downloading image from external provider: ${downloadUrl}`);
    
    // 3. Fetch image from URL
    const response = await fetch(downloadUrl, { headers });
    if (!response.ok) {
      logger.error(`[Media Download] Failed to fetch image: ${response.status} ${response.statusText}`);
      return NextResponse.json({ error: `Failed to fetch image from provider: ${response.statusText}` }, { status: response.status });
    }

    // 4. Read arrayBuffer and upload to Supabase
    const arrayBuffer = await response.arrayBuffer();
    const imageBuffer = Buffer.from(arrayBuffer);

    // Detect MIME type from headers, default to image/png
    const contentType = response.headers.get('content-type') || 'image/png';
    
    // Generate unique storage path
    const cleanFilename = filename 
      ? `${Date.now()}_${filename.replace(/[^a-zA-Z0-9.\-_]/g, '')}`
      : `external_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.png`;
    const storagePath = `public/${cleanFilename}`;

    const supabase = createSupabaseServerClient();
    const { error: uploadError } = await supabase.storage
      .from('post-media')
      .upload(storagePath, imageBuffer, {
        contentType,
        upsert: true,
      });

    if (uploadError) {
      logger.error(`[Media Download] Supabase upload failed: ${uploadError.message}`);
      return NextResponse.json({ error: `Supabase upload failed: ${uploadError.message}` }, { status: 500 });
    }

    const { data: { publicUrl } } = supabase.storage
      .from('post-media')
      .getPublicUrl(storagePath);

    logger.info(`[Media Download] Successfully uploaded external image to Supabase: ${publicUrl}`);

    return NextResponse.json({ success: true, url: publicUrl });
  } catch (error: any) {
    logger.error('[Media Download] Ingestion failed', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
