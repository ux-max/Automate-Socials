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
    const errorDescription = searchParams.get('error_description');

    if (error || !code) {
      const errMsg = `[LinkedIn OAuth Callback] LinkedIn error: ${error} - ${errorDescription}`;
      console.error(errMsg);
      try {
        fs.appendFileSync('linkedin_error.log', `${new Date().toISOString()} - ${errMsg}\n`);
      } catch (e) {}
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard?error=${encodeURIComponent(
          errorDescription || 'LinkedIn authentication failed'
        )}`
      );
    }

    // 1. Get current authenticated user
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      try {
        fs.appendFileSync('linkedin_error.log', `${new Date().toISOString()} - Unauthorized: authUser is null\n`);
      } catch (e) {}
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/login?error=SessionExpired`
      );
    }

    // 2. Exchange authorization code for access token
    const tokenRes = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: process.env.LINKEDIN_REDIRECT_URI!,
        client_id: process.env.LINKEDIN_CLIENT_ID!,
        client_secret: process.env.LINKEDIN_CLIENT_SECRET!,
      }),
    });

    if (!tokenRes.ok) {
      const errBody = await tokenRes.text();
      const errMsg = `[LinkedIn OAuth Callback] Failed to exchange token. Status: ${tokenRes.status}, Body: ${errBody}`;
      console.error(errMsg);
      try {
        fs.appendFileSync('linkedin_error.log', `${new Date().toISOString()} - ${errMsg}\n`);
      } catch (e) {}
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard?error=TokenExchangeFailed`
      );
    }

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;
    const expiresIn = tokenData.expires_in; // in seconds

    // 3. Fetch user profile from LinkedIn OIDC userinfo endpoint
    const profileRes = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!profileRes.ok) {
      const errBody = await profileRes.text();
      const errMsg = `[LinkedIn OAuth Callback] Failed to fetch profile. Status: ${profileRes.status}, Body: ${errBody}`;
      console.error(errMsg);
      try {
        fs.appendFileSync('linkedin_error.log', `${new Date().toISOString()} - ${errMsg}\n`);
      } catch (e) {}
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard?error=ProfileFetchFailed`
      );
    }

    const profileData = await profileRes.json();
    const linkedinId = profileData.sub;
    const name = profileData.name;
    const picture = profileData.picture || null;

    // 4. Retrieve the user's workspace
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
      // Sync user and create default workspace if not present
      const syncRes = await fetch(
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/user/sync`,
        { method: 'POST', headers: { Cookie: request.headers.get('cookie') || '' } }
      );
      if (!syncRes.ok) {
        const errMsg = `[LinkedIn OAuth Callback] Sync failed with status: ${syncRes.status}`;
        console.error(errMsg);
        try {
          fs.appendFileSync('linkedin_error.log', `${new Date().toISOString()} - ${errMsg}\n`);
        } catch (e) {}
        return NextResponse.redirect(
          `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard?error=SyncFailed`
        );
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
      const errMsg = `[LinkedIn OAuth Callback] No workspace found for user: ${authUser.id}`;
      console.error(errMsg);
      try {
        fs.appendFileSync('linkedin_error.log', `${new Date().toISOString()} - ${errMsg}\n`);
      } catch (e) {}
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard?error=NoWorkspaceFound`
      );
    }

    // 5. Connect or update the channel in database
    const expiresAt = expiresIn ? new Date(Date.now() + expiresIn * 1000) : null;
    await prisma.socialChannel.upsert({
      where: {
        workspaceId_platform_platformId: {
          workspaceId: workspace.id,
          platform: 'linkedin',
          platformId: linkedinId,
        },
      },
      create: {
        workspaceId: workspace.id,
        platform: 'linkedin',
        platformId: linkedinId,
        username: name,
        profilePic: picture,
        accessToken,
        expiresAt,
      },
      update: {
        username: name,
        profilePic: picture,
        accessToken,
        expiresAt,
        updatedAt: new Date(),
      },
    });

    try {
      fs.appendFileSync('linkedin_error.log', `${new Date().toISOString()} - Success: connected ${name} (${linkedinId})\n`);
    } catch (e) {}

    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard`
    );
  } catch (err: any) {
    const errMsg = `[LinkedIn OAuth Callback] Internal Error: ${err.message}\nStack: ${err.stack}`;
    console.error(errMsg);
    try {
      fs.appendFileSync('linkedin_error.log', `${new Date().toISOString()} - ${errMsg}\n`);
    } catch (e) {}
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard?error=InternalCallbackError`
    );
  }
}
