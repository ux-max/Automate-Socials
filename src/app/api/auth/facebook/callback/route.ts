import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import fs from 'fs';

export const dynamic = 'force-dynamic';

function logError(message: string) {
  console.error(message);
  try {
    fs.appendFileSync('facebook_error.log', `${new Date().toISOString()} - ${message}\n`);
  } catch (e) {}
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const error = searchParams.get('error');
    const errorDescription = searchParams.get('error_description');

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const redirectUri = `${appUrl.replace(/\/$/, '')}/api/auth/facebook/callback`;

    if (error) {
      const errMsg = `[Facebook OAuth Callback] Meta error: ${error} - ${errorDescription}`;
      logError(errMsg);
      return NextResponse.redirect(`${appUrl}/dashboard?error=MetaAuthFailed&desc=${encodeURIComponent(errorDescription || '')}`);
    }

    if (!code) {
      logError('[Facebook OAuth Callback] No code provided in authorization callback.');
      return NextResponse.redirect(`${appUrl}/dashboard?error=NoCodeProvided`);
    }

    // 1. Get Authenticated Supabase User
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      logError('[Facebook OAuth Callback] Unauthorized: authUser is null');
      return NextResponse.redirect(`${appUrl}/login?error=SessionExpired`);
    }

    // 2. Retrieve User Workspace
    let user = await prisma.user.findUnique({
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
      // Sync user if not synced
      const syncRes = await fetch(`${appUrl}/api/user/sync`, {
        method: 'POST',
        headers: { Cookie: request.headers.get('cookie') || '' },
      });
      if (!syncRes.ok) {
        logError(`[Facebook OAuth Callback] User sync failed with status: ${syncRes.status}`);
        return NextResponse.redirect(`${appUrl}/dashboard?error=SyncFailed`);
      }
      user = await prisma.user.findUnique({
        where: { id: authUser.id },
        include: {
          memberships: {
            include: {
              workspace: true,
            },
          },
        },
      });
    }

    const workspace = user?.memberships[0]?.workspace;
    if (!workspace) {
      logError(`[Facebook OAuth Callback] No workspace found for user: ${authUser.id}`);
      return NextResponse.redirect(`${appUrl}/dashboard?error=NoWorkspaceFound`);
    }

    // 3. Exchange Code for Facebook User Token
    const clientId = process.env.META_APP_ID;
    const clientSecret = process.env.META_APP_SECRET;

    if (!clientId || !clientSecret) {
      logError('[Facebook OAuth Callback] Missing Meta app credentials in environment configuration.');
      return NextResponse.redirect(`${appUrl}/dashboard?error=MissingAppCredentials`);
    }

    const tokenRes = await fetch(`https://graph.facebook.com/v20.0/oauth/access_token?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&client_secret=${clientSecret}&code=${code}`);

    if (!tokenRes.ok) {
      const errText = await tokenRes.text();
      logError(`[Facebook OAuth Callback] Short-lived token exchange failed: ${tokenRes.status} - ${errText}`);
      return NextResponse.redirect(`${appUrl}/dashboard?error=TokenExchangeFailed`);
    }

    const tokenData = await tokenRes.json();
    const shortLivedToken = tokenData.access_token;

    // 4. Exchange Short-Lived User Token for Long-Lived User Token
    const longLivedTokenUrl = `https://graph.facebook.com/v20.0/oauth/access_token?grant_type=fb_exchange_token&client_id=${clientId}&client_secret=${clientSecret}&fb_exchange_token=${shortLivedToken}`;
    
    const longLivedTokenRes = await fetch(longLivedTokenUrl);
    if (!longLivedTokenRes.ok) {
      const errText = await longLivedTokenRes.text();
      logError(`[Facebook OAuth Callback] Long-lived token exchange failed: ${longLivedTokenRes.status} - ${errText}`);
      return NextResponse.redirect(`${appUrl}/dashboard?error=LongLivedTokenFailed`);
    }

    const longLivedTokenData = await longLivedTokenRes.json();
    const longLivedToken = longLivedTokenData.access_token;
    const expiresIn = longLivedTokenData.expires_in || (60 * 24 * 60 * 60); // Default to 60 days
    const expiresAt = new Date(Date.now() + expiresIn * 1000);

    // 5. Fetch Facebook Pages the user manages (both personal and business-managed)
    const pageIds = new Set<string>();

    // A. Query debug_token to get granular scopes and find which Page IDs were approved by the user
    try {
      const debugRes = await fetch(`https://graph.facebook.com/debug_token?input_token=${longLivedToken}&access_token=${clientId}|${clientSecret}`);
      if (debugRes.ok) {
        const debugData = await debugRes.json();
        logError(`[DEBUG TOKEN FULL]: ${JSON.stringify(debugData, null, 2)}`);
        
        const granularScopes = debugData.data?.granular_scopes || [];
        for (const gs of granularScopes) {
          if (gs.scope?.startsWith('pages_') && gs.target_ids) {
            for (const id of gs.target_ids) {
              pageIds.add(id);
            }
          }
        }
      } else {
        const errText = await debugRes.text();
        logError(`[Facebook OAuth Callback] debug_token query failed: ${debugRes.status} - ${errText}`);
      }
    } catch (e) {
      logError(`[Facebook OAuth Callback] debug_token query error: ${e}`);
    }

    // B. Query me/accounts (standard pages) as an additional source
    try {
      const accountsRes = await fetch(`https://graph.facebook.com/v20.0/me/accounts?fields=id&access_token=${longLivedToken}`);
      if (accountsRes.ok) {
        const accountsData = await accountsRes.json();
        for (const p of accountsData.data || []) {
          if (p.id) pageIds.add(p.id);
        }
      } else {
        const errText = await accountsRes.text();
        logError(`[Facebook OAuth Callback] me/accounts query failed: ${accountsRes.status} - ${errText}`);
      }
    } catch (e) {
      logError(`[Facebook OAuth Callback] me/accounts query error: ${e}`);
    }

    logError(`[Facebook OAuth Callback] Discovered Page IDs: ${JSON.stringify(Array.from(pageIds))}`);

    // Fetch user basic profile (for logging/debugging purposes)
    try {
      const meRes = await fetch(`https://graph.facebook.com/v20.0/me?fields=id,name,email&access_token=${longLivedToken}`);
      const meData = await meRes.json();
      logError(`[DEBUG ME PROFILE]: ${JSON.stringify(meData, null, 2)}`);
    } catch (e) {
      logError(`[DEBUG ERROR]: ${e}`);
    }

    // C. Fetch details and page access tokens for each unique page ID
    const pagesList: any[] = [];
    for (const pageId of Array.from(pageIds)) {
      try {
        const pageDetailRes = await fetch(`https://graph.facebook.com/v20.0/${pageId}?fields=id,name,access_token,picture{url}&access_token=${longLivedToken}`);
        if (pageDetailRes.ok) {
          const pageDetail = await pageDetailRes.json();
          if (pageDetail.access_token) {
            pagesList.push(pageDetail);
          } else {
            logError(`[Facebook OAuth Callback] Page ${pageId} did not return access_token.`);
          }
        } else {
          const errText = await pageDetailRes.text();
          logError(`[Facebook OAuth Callback] Failed to fetch details for page ${pageId}: ${pageDetailRes.status} - ${errText}`);
        }
      } catch (e) {
        logError(`[Facebook OAuth Callback] Error fetching details for page ${pageId}: ${e}`);
      }
    }

    logError(`[Facebook OAuth Callback] Final pages list: ${JSON.stringify(pagesList)}`);

    let connectedCount = 0;

    for (const page of pagesList) {
      const pageId = page.id;
      const pageName = page.name;
      const pageToken = page.access_token; // The Page Access Token
      const profilePic = page.picture?.data?.url || null;

      // Save channel to Database using the Page Token
      await prisma.socialChannel.upsert({
        where: {
          workspaceId_platform_platformId: {
            workspaceId: workspace.id,
            platform: 'facebook',
            platformId: pageId,
          },
        },
        create: {
          workspaceId: workspace.id,
          platform: 'facebook',
          platformId: pageId,
          username: pageName,
          profilePic,
          accessToken: pageToken,
          expiresAt, // Page access tokens derived from long-lived user tokens do not expire, but we'll save it anyway
        },
        update: {
          username: pageName,
          profilePic,
          accessToken: pageToken,
          expiresAt,
          updatedAt: new Date(),
        },
      });

      console.log(`[Facebook OAuth Callback] Connected Facebook Page: ${pageName} (ID: ${pageId})`);
      connectedCount++;
    }

    if (connectedCount === 0) {
      return NextResponse.redirect(`${appUrl}/dashboard?error=NoFacebookPagesFound`);
    }

    return NextResponse.redirect(`${appUrl}/dashboard?success=FacebookConnected`);
  } catch (err: any) {
    const errMsg = `[Facebook OAuth Callback] Internal Server Error: ${err.message}\nStack: ${err.stack}`;
    logError(errMsg);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    return NextResponse.redirect(`${appUrl}/dashboard?error=InternalServerError`);
  }
}
