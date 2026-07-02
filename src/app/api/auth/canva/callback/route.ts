import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const error = searchParams.get('error');
    const state = searchParams.get('state');

    if (error || !code) {
      logger.error(`[Canva OAuth Callback] Canva error: ${error}`);
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/compose?error=${encodeURIComponent(
          error || 'Canva authentication failed'
        )}`
      );
    }

    if (state !== 'canva_oauth_state_12345') {
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/compose?error=StateMismatch`
      );
    }

    // 1. Get current authenticated user
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/login?error=SessionExpired`
      );
    }

    // 2. Retrieve code_verifier from cookies
    const cookieStore = cookies();
    const verifier = cookieStore.get('canva_code_verifier')?.value;
    if (!verifier) {
      logger.error('[Canva OAuth Callback] Code verifier missing from cookies');
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/compose?error=VerifierMissing`
      );
    }

    // 3. Exchange authorization code for access token
    const clientId = process.env.CANVA_CLIENT_ID || process.env.CANVA_APP_ID || process.env.NEXT_PUBLIC_CANVA_APP_ID;
    const clientSecret = process.env.CANVA_CLIENT_SECRET;
    const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/auth/canva/callback`;

    if (!clientSecret) {
      logger.error('[Canva OAuth Callback] CANVA_CLIENT_SECRET is not configured in .env.local');
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/compose?error=CanvaClientSecretMissing`
      );
    }

    const tokenRes = await fetch('https://api.canva.com/rest/v1/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: clientId!,
        client_secret: clientSecret,
        code_verifier: verifier,
      }),
    });

    if (!tokenRes.ok) {
      const errBody = await tokenRes.text();
      logger.error(`[Canva OAuth Callback] Failed to exchange token. Body: ${errBody}`);
      return NextResponse.redirect(
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/compose?error=TokenExchangeFailed`
      );
    }

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;
    const refreshToken = tokenData.refresh_token;
    const expiresIn = tokenData.expires_in;

    // 4. Fetch user profile from Canva
    let username = 'Canva User';
    try {
      const profileRes = await fetch('https://api.canva.com/rest/v1/users/me/profile', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (profileRes.ok) {
        const profileData = await profileRes.json();
        username = profileData.profile?.display_name || username;
      }
    } catch (err) {
      logger.error('[Canva OAuth Callback] Failed to fetch user profile, using fallback username', err);
    }

    // 5. Retrieve the user's workspace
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
        `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/compose?error=WorkspaceNotFound`
      );
    }

    const workspaceId = user.memberships[0].workspaceId;
    const expiresAt = new Date(Date.now() + expiresIn * 1000);

    // 6. Save or update the Canva third-party integration
    await prisma.thirdPartyIntegration.upsert({
      where: {
        workspaceId_platform: {
          workspaceId,
          platform: 'canva',
        },
      },
      update: {
        accessToken,
        refreshToken: refreshToken || undefined,
        expiresAt,
        username,
      },
      create: {
        workspaceId,
        platform: 'canva',
        accessToken,
        refreshToken: refreshToken || null,
        expiresAt,
        username,
      },
    });

    // Clean up cookie
    cookieStore.delete('canva_code_verifier');

    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/compose?success=CanvaConnected`
    );
  } catch (error: any) {
    logger.error('[Canva OAuth Callback] Unexpected error:', error);
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/compose?error=${encodeURIComponent(
        error?.message || 'InternalError'
      )}`
    );
  }
}
