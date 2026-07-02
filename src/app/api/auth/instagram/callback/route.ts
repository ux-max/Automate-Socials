import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import fs from 'fs';

export const dynamic = 'force-dynamic';

function logError(message: string) {
  console.error(message);
  try {
    fs.appendFileSync('instagram_error.log', `${new Date().toISOString()} - ${message}\n`);
  } catch (e) {}
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const error = searchParams.get('error');
    const errorDescription = searchParams.get('error_description');

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    if (error) {
      const errMsg = `[Instagram OAuth Callback] Meta error: ${error} - ${errorDescription}`;
      logError(errMsg);
      return NextResponse.redirect(`${appUrl}/dashboard?error=MetaAuthFailed&desc=${encodeURIComponent(errorDescription || '')}`);
    }

    if (!code) {
      logError('[Instagram OAuth Callback] No code provided in authorization callback.');
      return NextResponse.redirect(`${appUrl}/dashboard?error=NoCodeProvided`);
    }

    // 1. Get Authenticated Supabase User
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      logError('[Instagram OAuth Callback] Unauthorized: authUser is null');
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
        logError(`[Instagram OAuth Callback] User sync failed with status: ${syncRes.status}`);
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
      logError(`[Instagram OAuth Callback] No workspace found for user: ${authUser.id}`);
      return NextResponse.redirect(`${appUrl}/dashboard?error=NoWorkspaceFound`);
    }

    // 3. Check for Developer Bypass Mode
    if (code === 'mock_bypass_code') {
      console.log('[Instagram OAuth Callback] Executing Developer Bypass Mode.');
      const mockPlatformId = 'ig_mock_12345';
      const mockUsername = 'instagram_developer_bypass';
      const mockProfilePic = 'https://api.dicebear.com/7.x/avataaars/svg?seed=Instagram';
      const mockAccessToken = 'mock_bypass_token_abc123';
      const mockExpiresAt = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000); // 60 days

      await prisma.socialChannel.upsert({
        where: {
          workspaceId_platform_platformId: {
            workspaceId: workspace.id,
            platform: 'instagram',
            platformId: mockPlatformId,
          },
        },
        create: {
          workspaceId: workspace.id,
          platform: 'instagram',
          platformId: mockPlatformId,
          username: mockUsername,
          profilePic: mockProfilePic,
          accessToken: mockAccessToken,
          expiresAt: mockExpiresAt,
        },
        update: {
          username: mockUsername,
          profilePic: mockProfilePic,
          accessToken: mockAccessToken,
          expiresAt: mockExpiresAt,
          updatedAt: new Date(),
        },
      });

      console.log(`[Instagram OAuth Callback] Successfully connected Mock Instagram: ${mockUsername}`);
      return NextResponse.redirect(`${appUrl}/dashboard?success=InstagramConnected`);
    }

    // 4. Exchange Code for Facebook User Token
    const clientId = process.env.META_APP_ID;
    const clientSecret = process.env.META_APP_SECRET;
    const redirectUri = process.env.META_REDIRECT_URI;

    if (!clientId || !clientSecret || !redirectUri) {
      logError('[Instagram OAuth Callback] Missing Meta app credentials in environment configuration.');
      return NextResponse.redirect(`${appUrl}/dashboard?error=MissingAppCredentials`);
    }

    const tokenRes = await fetch(`https://graph.facebook.com/v20.0/oauth/access_token?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&client_secret=${clientSecret}&code=${code}`);

    if (!tokenRes.ok) {
      const errText = await tokenRes.text();
      logError(`[Instagram OAuth Callback] Short-lived token exchange failed: ${tokenRes.status} - ${errText}`);
      return NextResponse.redirect(`${appUrl}/dashboard?error=TokenExchangeFailed`);
    }

    const tokenData = await tokenRes.json();
    const shortLivedToken = tokenData.access_token;

    // 5. Exchange Short-Lived User Token for Long-Lived User Token
    const longLivedTokenUrl = `https://graph.facebook.com/v20.0/oauth/access_token?grant_type=fb_exchange_token&client_id=${clientId}&client_secret=${clientSecret}&fb_exchange_token=${shortLivedToken}`;
    
    const longLivedTokenRes = await fetch(longLivedTokenUrl);
    if (!longLivedTokenRes.ok) {
      const errText = await longLivedTokenRes.text();
      logError(`[Instagram OAuth Callback] Long-lived token exchange failed: ${longLivedTokenRes.status} - ${errText}`);
      return NextResponse.redirect(`${appUrl}/dashboard?error=LongLivedTokenFailed`);
    }

    const longLivedTokenData = await longLivedTokenRes.json();
    const longLivedToken = longLivedTokenData.access_token;
    const expiresIn = longLivedTokenData.expires_in || (60 * 24 * 60 * 60); // Default to 60 days
    const expiresAt = new Date(Date.now() + expiresIn * 1000);

    // 6. Fetch Facebook Pages to find linked Instagram Accounts
    const pageIds = new Set<string>();

    // A. Query debug_token to get granular scopes and find Page IDs
    try {
      const debugRes = await fetch(`https://graph.facebook.com/debug_token?input_token=${longLivedToken}&access_token=${clientId}|${clientSecret}`);
      if (debugRes.ok) {
        const debugData = await debugRes.json();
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
        logError(`[Instagram OAuth Callback] debug_token query failed: ${debugRes.status} - ${errText}`);
      }
    } catch (e) {
      logError(`[Instagram OAuth Callback] debug_token query error: ${e}`);
    }

    // B. Query me/accounts (standard pages) as an additional source
    try {
      const accountsRes = await fetch(`https://graph.facebook.com/v20.0/me/accounts?fields=id&access_token=${longLivedToken}`);
      if (accountsRes.ok) {
        const accountsData = await accountsRes.json();
        for (const p of accountsData.data || []) {
          if (p.id) pageIds.add(p.id);
        }
      }
    } catch (e) {
      logError(`[Instagram OAuth Callback] me/accounts query error: ${e}`);
    }

    logError(`[Instagram OAuth Callback] Discovered Page IDs: ${JSON.stringify(Array.from(pageIds))}`);

    // C. Fetch page access token for each unique page ID
    const pagesList: any[] = [];
    for (const pageId of Array.from(pageIds)) {
      try {
        const pageDetailRes = await fetch(`https://graph.facebook.com/v20.0/${pageId}?fields=id,name,access_token&access_token=${longLivedToken}`);
        if (pageDetailRes.ok) {
          const pageDetail = await pageDetailRes.json();
          if (pageDetail.access_token) {
            pagesList.push(pageDetail);
          } else {
            logError(`[Instagram OAuth Callback] Page ${pageId} did not return access_token.`);
          }
        } else {
          const errText = await pageDetailRes.text();
          logError(`[Instagram OAuth Callback] Failed to fetch details for page ${pageId}: ${pageDetailRes.status} - ${errText}`);
        }
      } catch (e) {
        logError(`[Instagram OAuth Callback] Error fetching details for page ${pageId}: ${e}`);
      }
    }

    logError(`[Instagram OAuth Callback] Final pages list to check for IG accounts: ${JSON.stringify(pagesList)}`);

    let connectedCount = 0;

    for (const page of pagesList) {
      const pageToken = page.access_token; // The Page Access Token

      // Check if page has a linked Instagram Business Account
      const igRes = await fetch(`https://graph.facebook.com/v20.0/${page.id}?fields=instagram_business_account&access_token=${pageToken}`);
      if (!igRes.ok) continue;
      const igData = await igRes.json();

      if (igData.instagram_business_account) {
        const finalIgId = igData.instagram_business_account.id;

        // Fetch Instagram Profile details
        const profileUrl = `https://graph.facebook.com/v20.0/${finalIgId}?fields=username,profile_picture_url&access_token=${pageToken}`;
        const profileRes = await fetch(profileUrl);
        if (!profileRes.ok) continue;
        
        const profileData = await profileRes.json();
        const username = profileData.username;
        const profilePic = profileData.profile_picture_url || null;

        // Save channel to Database using the Page Token (which is what Graph API expects for most ops)
        await prisma.socialChannel.upsert({
          where: {
            workspaceId_platform_platformId: {
              workspaceId: workspace.id,
              platform: 'instagram',
              platformId: finalIgId,
            },
          },
          create: {
            workspaceId: workspace.id,
            platform: 'instagram',
            platformId: finalIgId,
            username,
            profilePic,
            accessToken: pageToken,
            expiresAt,
          },
          update: {
            username,
            profilePic,
            accessToken: pageToken,
            expiresAt,
            updatedAt: new Date(),
          },
        });

        console.log(`[Instagram OAuth Callback] Connected Instagram Business Account: ${username} (ID: ${finalIgId})`);
        connectedCount++;
      }
    }

    if (connectedCount === 0) {
      return NextResponse.redirect(`${appUrl}/dashboard?error=NoInstagramAccountsFound`);
    }

    return NextResponse.redirect(`${appUrl}/dashboard?success=InstagramConnected`);
  } catch (err: any) {
    const errMsg = `[Instagram OAuth Callback] Internal Server Error: ${err.message}\nStack: ${err.stack}`;
    logError(errMsg);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    return NextResponse.redirect(`${appUrl}/dashboard?error=InternalServerError`);
  }
}
