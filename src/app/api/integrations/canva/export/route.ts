import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser, createSupabaseServerClient } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate user
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      logger.warn('[Canva Export] Unauthorized access attempt');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Parse request payload
    const body = await req.json();
    const { designId } = body;

    if (!designId) {
      return NextResponse.json({ error: 'designId is required' }, { status: 400 });
    }

    // 3. Retrieve user's workspace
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

    // 4. Retrieve the Canva integration
    const integration = await prisma.thirdPartyIntegration.findUnique({
      where: {
        workspaceId_platform: {
          workspaceId,
          platform: 'canva',
        },
      },
    });

    if (!integration || !integration.accessToken) {
      return NextResponse.json({ error: 'Canva is not connected' }, { status: 400 });
    }

    let accessToken = integration.accessToken;
    const expiresAt = integration.expiresAt;

    // 5. Auto-refresh if token is expiring within 5 minutes
    const isExpiring = expiresAt && (new Date(expiresAt).getTime() - Date.now() < 5 * 60 * 1000);
    if (isExpiring && integration.refreshToken) {
      logger.info(`[Canva Export] Access token expiring soon. Refreshing for workspace ${workspaceId}...`);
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
          const newExpiresAt = new Date(Date.now() + data.expires_in * 1000);
          
          const updated = await prisma.thirdPartyIntegration.update({
            where: { id: integration.id },
            data: {
              accessToken: data.access_token,
              expiresAt: newExpiresAt,
              ...(data.refresh_token ? { refreshToken: data.refresh_token } : {}),
            },
          });
          accessToken = updated.accessToken;
          logger.info(`[Canva Export] Successfully refreshed Canva access token for workspace ${workspaceId}`);
        } else {
          const errText = await refreshRes.text();
          logger.error(`[Canva Export] Failed to refresh Canva access token: ${errText}`);
        }
      } catch (err) {
        logger.error('[Canva Export] Error auto-refreshing token during export', err);
      }
    }

    logger.info(`[Canva Export] Starting export for design ${designId} in workspace ${workspaceId}`);

    // 6. Start design export job
    const exportResponse = await fetch('https://api.canva.com/rest/v1/exports', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        design_id: designId,
        format: {
          type: 'png',
        },
      }),
    });

    if (!exportResponse.ok) {
      const errorText = await exportResponse.text();
      logger.error(`[Canva Export] Failed to trigger export job: ${exportResponse.status} - ${errorText}`);
      return NextResponse.json({ error: `Failed to trigger export: ${errorText}` }, { status: exportResponse.status });
    }

    const exportData = await exportResponse.json();
    const jobId = exportData.job?.id;
    let jobStatus = exportData.job?.status || 'in_progress';
    let downloadUrls: string[] = exportData.job?.urls || [];

    let lastPollResponseData: any = null;

    logger.info(`[Canva Export] Export job initiated: ${jobId}. Polling status...`);

    // 7. Poll export job status
    let attempts = 0;
    const maxAttempts = 30; // 30 attempts * 2.0s = 60s max timeout

    while ((jobStatus === 'in_progress' || jobStatus === 'scheduled') && attempts < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      attempts++;

      const pollResponse = await fetch(`https://api.canva.com/rest/v1/exports/${jobId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (pollResponse.ok) {
        const pollData = await pollResponse.json();
        lastPollResponseData = pollData;
        jobStatus = pollData.job?.status;
        logger.info(`[Canva Export] Polling job ${jobId} (Attempt ${attempts}): Status is ${jobStatus}`);
        
        if (jobStatus === 'success') {
          downloadUrls = pollData.job?.urls || [];
          break;
        } else if (jobStatus === 'failed') {
          const errMsg = pollData.job?.error?.message || 'Export job failed';
          logger.error(`[Canva Export] Canva reports export failed: ${errMsg}`);
          return NextResponse.json({ error: `Canva export failed: ${errMsg}` }, { status: 400 });
        }
      } else {
        const errText = await pollResponse.text();
        logger.error(`[Canva Export] Polling failed with code ${pollResponse.status}: ${errText}`);
        return NextResponse.json({ error: `Polling failed with status ${pollResponse.status}: ${errText}` }, { status: pollResponse.status });
      }
    }

    if (jobStatus !== 'success' || downloadUrls.length === 0) {
      logger.error(`[Canva Export] Export timed out or returned no download URLs. Status: ${jobStatus}, attempts: ${attempts}, urls length: ${downloadUrls.length}`);
      return NextResponse.json({ 
        error: `Export failed. Status: ${jobStatus}, Attempts: ${attempts}, URLs: ${downloadUrls.length}. Response: ${JSON.stringify(exportData || {})} / Poll: ${JSON.stringify(lastPollResponseData || {})}` 
      }, { status: 408 });
    }

    const downloadUrl = downloadUrls[0];
    logger.info(`[Canva Export] Fetching exported design asset from: ${downloadUrl}`);

    // 8. Download the exported asset from Canva
    const fileResponse = await fetch(downloadUrl);
    if (!fileResponse.ok) {
      logger.error(`[Canva Export] Failed to download exported file: ${fileResponse.status} ${fileResponse.statusText}`);
      return NextResponse.json({ error: 'Failed to download exported asset' }, { status: fileResponse.status });
    }

    const arrayBuffer = await fileResponse.arrayBuffer();
    const imageBuffer = Buffer.from(arrayBuffer);
    const contentType = fileResponse.headers.get('content-type') || 'image/png';

    // 9. Upload to Supabase Storage
    const cleanFilename = `canva_${designId}_${Date.now()}.png`;
    const storagePath = `public/${cleanFilename}`;

    const supabase = createSupabaseServerClient();
    const { error: uploadError } = await supabase.storage
      .from('post-media')
      .upload(storagePath, imageBuffer, {
        contentType,
        upsert: true,
      });

    if (uploadError) {
      logger.error(`[Canva Export] Supabase upload failed: ${uploadError.message}`);
      return NextResponse.json({ error: `Supabase upload failed: ${uploadError.message}` }, { status: 500 });
    }

    const { data: { publicUrl } } = supabase.storage
      .from('post-media')
      .getPublicUrl(storagePath);

    logger.info(`[Canva Export] Successfully exported and uploaded to Supabase: ${publicUrl}`);

    return NextResponse.json({ success: true, url: publicUrl });
  } catch (error: any) {
    logger.error('[Canva Export] Unexpected error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
