import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export async function GET() {
  const clientId = process.env.CANVA_CLIENT_ID || process.env.CANVA_APP_ID || process.env.NEXT_PUBLIC_CANVA_APP_ID;
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/auth/canva/callback`;

  if (!clientId) {
    return NextResponse.json({ error: 'Canva Client ID is not configured' }, { status: 500 });
  }

  // Generate PKCE code verifier and challenge
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto
    .createHash('sha256')
    .update(verifier)
    .digest('base64url');

  // Store code_verifier in cookies to retrieve during callback
  const cookieStore = cookies();
  cookieStore.set('canva_code_verifier', verifier, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 15, // 15 minutes
  });

  const scopes = 'design:meta:read design:content:read profile:read';
  const state = 'canva_oauth_state_12345';
  
  const authUrl = `https://www.canva.com/api/oauth/authorize?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(
    redirectUri
  )}&scope=${encodeURIComponent(scopes)}&code_challenge=${challenge}&code_challenge_method=s256&state=${state}`;

  return NextResponse.redirect(authUrl);
}
