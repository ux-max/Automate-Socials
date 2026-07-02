import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import fs from 'fs';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const error = searchParams.get('error');
    const state = searchParams.get('state');

    if (error || !code) {
      console.error(`[Google OAuth Callback] Google error: ${error}`);
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard?error=${encodeURIComponent(
          error || 'Google authentication failed'
        )}`
      );
    }

    // 1. Get current authenticated user
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/login?error=SessionExpired`
      );
    }

    // 2. Exchange authorization code for access token
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: process.env.GOOGLE_REDIRECT_URI!,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      }),
    });

    if (!tokenRes.ok) {
      const errBody = await tokenRes.text();
      console.error(`[Google OAuth Callback] Failed to exchange token. Body: ${errBody}`);
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard?error=TokenExchangeFailed`
      );
    }

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;
    const refreshToken = tokenData.refresh_token; // Keep this safe!
    const expiresIn = tokenData.expires_in;

    // 3. Fetch user profile from Google UserInfo endpoint
    const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!profileRes.ok) {
      console.error('[Google OAuth Callback] Failed to fetch profile.');
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard?error=ProfileFetchFailed`
      );
    }

    const profileData = await profileRes.json();
    const googleId = profileData.id;
    const name = profileData.name;
    const picture = profileData.picture || null;

    // 4. Retrieve the user's workspace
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
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard?error=WorkspaceNotFound`
      );
    }

    const workspaceId = user.memberships[0].workspaceId;

    if (state === 'google_drive_oauth_state_12345') {
      const expiresAt = new Date(Date.now() + expiresIn * 1000);
      await prisma.thirdPartyIntegration.upsert({
        where: {
          workspaceId_platform: {
            workspaceId,
            platform: 'google-drive',
          },
        },
        update: {
          accessToken,
          refreshToken: refreshToken || undefined,
          expiresAt,
          username: profileData.email || name,
        },
        create: {
          workspaceId,
          platform: 'google-drive',
          accessToken,
          refreshToken: refreshToken || null,
          expiresAt,
          username: profileData.email || name,
        },
      });

      return NextResponse.redirect(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/compose?success=GoogleDriveConnected`);
    }

    // 5. Fetch the user's Business Locations
    // We import here to avoid circular dependencies or just use the fetch directly
    let finalPlatformId = googleId;
    let finalName = name;
    
    try {
      // First get the accounts
      const accRes = await fetch('https://mybusinessbusinessinformation.googleapis.com/v1/accounts?readMask=name', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (accRes.ok) {
        const accData = await accRes.json();
        if (accData.accounts && accData.accounts.length > 0) {
          const accountName = accData.accounts[0].name;
          // Then get locations for that account
          const locRes = await fetch(`https://mybusinessbusinessinformation.googleapis.com/v1/${accountName}/locations?readMask=name,title`, {
            headers: { Authorization: `Bearer ${accessToken}` },
          });
          if (locRes.ok) {
            const locData = await locRes.json();
            if (locData.locations && locData.locations.length > 0) {
              finalPlatformId = locData.locations[0].name; // 'accounts/{accountId}/locations/{locationId}'
              finalName = locData.locations[0].title || name;
            }
          }
        }
      }
    } catch (err) {
      console.error('[Google OAuth Callback] Error fetching locations', err);
    }

    // 6. Store the connected Google account in the database
    const expiresAt = new Date(Date.now() + expiresIn * 1000);

    const tokenToStore = refreshToken ? JSON.stringify({ access_token: accessToken, refresh_token: refreshToken }) : accessToken;

    await prisma.socialChannel.upsert({
      where: {
        workspaceId_platform_platformId: {
          workspaceId,
          platform: 'google',
          platformId: finalPlatformId,
        },
      },
      update: {
        username: finalName,
        profilePic: picture,
        accessToken: tokenToStore,
        expiresAt,
      },
      create: {
        workspaceId,
        platform: 'google',
        platformId: finalPlatformId,
        username: finalName,
        profilePic: picture,
        accessToken: tokenToStore,
        expiresAt,
      },
    });

    // 6. Redirect back to dashboard
    return NextResponse.redirect(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard?success=GoogleConnected`);

  } catch (error: any) {
    console.error('[Google OAuth Callback] Unexpected error:', error);
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard?error=${encodeURIComponent(
        error?.message || 'InternalError'
      )}`
    );
  }
}
